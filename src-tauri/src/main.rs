#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use once_cell::sync::Lazy;
use serde::Serialize;
use std::sync::Mutex;
use std::time::Instant;
use sysinfo::{Components, Disks, Networks, System};
use tauri::Emitter;
use tauri::Manager;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::TrayIconBuilder;
use tauri_plugin_dialog::DialogExt;

// ============ 全局系统监控状态 ============
struct SystemMonitor {
    system: System,
    networks: Networks,
    disks: Disks,
    components: Components,
    last_network_rx: u64,
    last_network_tx: u64,
    last_update: Instant,
}

static MONITOR: Lazy<Mutex<SystemMonitor>> = Lazy::new(|| {
    let mut system = System::new_all();
    let mut networks = Networks::new_with_refreshed_list();
    let mut disks = Disks::new_with_refreshed_list();
    let mut components = Components::new_with_refreshed_list();
    system.refresh_all();
    networks.refresh();
    disks.refresh();
    components.refresh();

    let (rx, tx) = calc_network_totals(&networks);

    Mutex::new(SystemMonitor {
        system,
        networks,
        disks,
        components,
        last_network_rx: rx,
        last_network_tx: tx,
        last_update: Instant::now(),
    })
});

fn calc_network_totals(networks: &Networks) -> (u64, u64) {
    let mut rx = 0u64;
    let mut tx = 0u64;
    for (_name, data) in networks.iter() {
        rx += data.total_received();
        tx += data.total_transmitted();
    }
    (rx, tx)
}

// ============ 数据结构 ============
#[derive(Serialize, Clone)]
struct DriveInfo {
    letter: String,
    name: String,
    total_gb: f64,
    used_gb: f64,
    free_gb: f64,
}

#[derive(Serialize, Clone)]
struct NetworkInterfaceInfo {
    name: String,
    mac_address: String,
    is_up: bool,
    rx_bytes: u64,
    tx_bytes: u64,
}

#[derive(Serialize, Clone)]
struct SystemOverview {
    os_name: String,
    os_short: String,
    os_version: String,
    kernel_version: String,
    cpu_brand: String,
    cpu_usage: f32,
    cpu_core_count: usize,
    cpu_freq_mhz: u64,
    cpu_temperature: f32,
    gpu_name: String,
    gpu_usage: f32,
    total_memory_gb: f64,
    used_memory_gb: f64,
    available_memory_gb: f64,
    drives: Vec<DriveInfo>,
    network_interfaces: Vec<NetworkInterfaceInfo>,
    storage_total_gb: f64,
    storage_available_gb: f64,
    gpu_list: Vec<GpuInfo>,
    ipv4_address: String,
    mac_address: String,
}

#[derive(Serialize, Clone)]
struct CpuDetails {
    brand: String,
    global_usage: f32,
    core_count: usize,
    physical_core_count: usize,
    frequency_mhz: u64,
    temperature: f32,
    per_core_usages: Vec<f32>,
}

#[derive(Serialize, Clone)]
struct GpuDetails {
    name: String,
    usage: f32,
    memory_total_mb: u64,
    memory_used_mb: u64,
    driver_version: String,
}

#[derive(Serialize, Clone)]
struct GpuInfo {
    name: String,
    memory_mb: u64,
}

#[derive(Serialize, Clone)]
struct AppInfo {
    name_cn: String,
    name_en: String,
    version: String,
    arch: String,
}

#[derive(Serialize, Clone)]
struct NetworkDetails {
    interfaces: Vec<NetworkInterfaceInfo>,
    upload_speed_mbps: f64,
    download_speed_mbps: f64,
    wifi_name: String,
}

// ============ 辅助函数 ============

fn get_local_ipv4() -> String {
    let socket = match std::net::UdpSocket::bind("0.0.0.0:0") {
        Ok(s) => s,
        Err(_) => return "未知".to_string(),
    };
    if socket.connect("8.8.8.8:80").is_err() {
        return "未知".to_string();
    }
    match socket.local_addr() {
        Ok(addr) => addr.ip().to_string(),
        Err(_) => "未知".to_string(),
    }
}

fn get_primary_mac(networks: &Networks) -> String {
    let mut fallback = None;
    for (name, data) in networks.iter() {
        let mac = data.mac_address().to_string();
        if !mac.is_empty() && mac != "00:00:00:00:00:00" {
            let lower = name.to_lowercase();
            // 排除虚拟/隧道接口
            if lower.contains("loopback")
                || lower.contains("pseudo")
                || lower.contains("virtual")
                || lower.contains("vmware")
                || lower.contains("hyper-v")
                || lower.contains("tap")
                || lower.contains("vpn")
                || lower.contains("veth")
                || lower.contains("docker")
                || lower.contains("teredo")
                || lower.contains("ppp")
            {
                continue;
            }
            // 优先物理网卡：Wi-Fi / WLAN / 以太网
            if lower.contains("wi-fi")
                || lower.contains("wlan")
                || lower.contains("ethernet")
                || lower.contains("以太网")
                || lower.contains("本地连接")
            {
                return mac;
            }
            if fallback.is_none() {
                fallback = Some(mac);
            }
        }
    }
    fallback.unwrap_or_else(|| "未知".to_string())
}

#[cfg(windows)]
fn get_wifi_name() -> String {
    let output = match std::process::Command::new("netsh")
        .args(["wlan", "show", "interfaces"])
        .output()
    {
        Ok(o) => o,
        Err(_) => return "未连接WiFi".to_string(),
    };
    let text = String::from_utf8_lossy(&output.stdout);
    for line in text.lines() {
        let trimmed = line.trim();
        if trimmed.starts_with("SSID") && !trimmed.starts_with("BSSID") {
            if let Some(idx) = trimmed.find(':') {
                let ssid = trimmed[idx + 1..].trim();
                if !ssid.is_empty() {
                    return ssid.to_string();
                }
            }
        }
    }
    "未连接WiFi".to_string()
}

#[cfg(not(windows))]
fn get_wifi_name() -> String {
    "未连接WiFi".to_string()
}

#[cfg(windows)]
fn get_gpu_list() -> Vec<GpuInfo> {
    use serde::Deserialize;
    use wmi::{COMLibrary, WMIConnection};

    #[derive(Deserialize, Debug)]
    #[allow(non_snake_case)]
    struct Win32VideoController {
        Name: Option<String>,
        AdapterRAM: Option<u64>,
    }

    let com = match COMLibrary::new() {
        Ok(c) => c,
        Err(_) => return vec![],
    };
    let wmi = match WMIConnection::new(com) {
        Ok(w) => w,
        Err(_) => return vec![],
    };

    let query: Result<Vec<Win32VideoController>, _> =
        wmi.raw_query("SELECT Name, AdapterRAM FROM Win32_VideoController");

    match query {
        Ok(controllers) => controllers
            .into_iter()
            .filter_map(|gpu| {
                let name = gpu.Name.unwrap_or_else(|| "未知显卡".to_string());
                if name.to_lowercase().contains("basic") || name.to_lowercase().contains("generic") {
                    return None;
                }
                let vram = gpu.AdapterRAM.unwrap_or(0) / 1024 / 1024;
                Some(GpuInfo { name, memory_mb: vram })
            })
            .collect(),
        Err(_) => vec![],
    }
}

#[cfg(not(windows))]
fn get_gpu_list() -> Vec<GpuInfo> {
    vec![]
}

// ============ GPU 名称获取（Windows WMI） ============
#[cfg(windows)]
fn get_gpu_info() -> (String, f32, u64, u64, String) {
    use serde::Deserialize;
    use wmi::{COMLibrary, WMIConnection};

    #[derive(Deserialize, Debug)]
    #[allow(non_snake_case)]
    struct Win32VideoController {
        Name: Option<String>,
        AdapterRAM: Option<u64>,
        DriverVersion: Option<String>,
    }

    let com = match COMLibrary::new() {
        Ok(c) => c,
        Err(_) => return ("未知显卡".to_string(), 0.0, 0, 0, "".to_string()),
    };
    let wmi = match WMIConnection::new(com) {
        Ok(w) => w,
        Err(_) => return ("未知显卡".to_string(), 0.0, 0, 0, "".to_string()),
    };

    let query: Result<Vec<Win32VideoController>, _> =
        wmi.raw_query("SELECT Name, AdapterRAM, DriverVersion FROM Win32_VideoController");

    match query {
        Ok(controllers) => {
            if let Some(gpu) = controllers.iter().find(|g| {
                g.Name
                    .as_ref()
                    .map(|n| {
                        let lower = n.to_lowercase();
                        !lower.contains("basic") && !lower.contains("generic")
                    })
                    .unwrap_or(false)
            }) {
                let name = gpu.Name.clone().unwrap_or_else(|| "未知显卡".to_string());
                let vram = gpu.AdapterRAM.unwrap_or(0) / 1024 / 1024;
                let driver = gpu.DriverVersion.clone().unwrap_or_default();
                return (name, 0.0, vram, 0, driver);
            }
            // fallback to first
            if let Some(gpu) = controllers.first() {
                let name = gpu.Name.clone().unwrap_or_else(|| "未知显卡".to_string());
                let vram = gpu.AdapterRAM.unwrap_or(0) / 1024 / 1024;
                let driver = gpu.DriverVersion.clone().unwrap_or_default();
                return (name, 0.0, vram, 0, driver);
            }
            ("未知显卡".to_string(), 0.0, 0, 0, "".to_string())
        }
        Err(_) => ("未知显卡".to_string(), 0.0, 0, 0, "".to_string()),
    }
}

#[cfg(not(windows))]
fn get_gpu_info() -> (String, f32, u64, u64, String) {
    ("未知显卡".to_string(), 0.0, 0, 0, "".to_string())
}

// ============ Commands ============

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! Welcome to 飞云工作台.", name)
}

// Win32 SetWindowPos 常量：强制框架重绘，不改变位置/大小/可见性
#[cfg(windows)]
const SWP_NOMOVE: u32 = 0x0002;
#[cfg(windows)]
const SWP_NOSIZE: u32 = 0x0001;
#[cfg(windows)]
const SWP_NOZORDER: u32 = 0x0004;
#[cfg(windows)]
const SWP_NOACTIVATE: u32 = 0x0010;
#[cfg(windows)]
const SWP_FRAMECHANGED: u32 = 0x0020;

#[cfg(windows)]
extern "system" {
    fn SetWindowPos(hwnd: isize, hwndinsertafter: isize, x: i32, y: i32, cx: i32, cy: i32, uflags: u32) -> i32;
}

/// 刷新窗口 acrylic 效果：通过 SetWindowPos(SWP_FRAMECHANGED) 强制 DWM 重新合成背景，
/// 修复壁纸快照问题。不触发窗口闪烁。
#[tauri::command]
fn refresh_acrylic(app: tauri::AppHandle) {
    #[cfg(windows)]
    if let Some(window) = app.get_webview_window("main") {
        if let Ok(hwnd) = window.hwnd() {
            unsafe {
                SetWindowPos(
                    hwnd.0 as isize,
                    0,
                    0,
                    0,
                    0,
                    0,
                    SWP_NOMOVE | SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE | SWP_FRAMECHANGED,
                );
            }
        }
    }
}

#[tauri::command]
fn get_app_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

#[tauri::command]
fn get_app_info() -> AppInfo {
    AppInfo {
        name_cn: "飞云工作台".to_string(),
        name_en: "Feiyun Desk".to_string(),
        version: env!("CARGO_PKG_VERSION").to_string(),
        arch: std::env::consts::ARCH.to_string(),
    }
}

#[tauri::command]
fn get_system_overview() -> Result<SystemOverview, String> {
    let mut monitor = MONITOR.lock().map_err(|e| e.to_string())?;

    monitor.system.refresh_all();
    monitor.networks.refresh();
    monitor.disks.refresh();

    let os_name = System::name().unwrap_or_else(|| "Unknown".to_string());
    let os_short = if os_name.to_lowercase().contains("windows") {
        "Win".to_string()
    } else if os_name.to_lowercase().contains("mac") {
        "Mac".to_string()
    } else {
        os_name.clone()
    };
    let os_version = System::os_version().unwrap_or_default();
    let kernel_version = System::kernel_version().unwrap_or_default();

    let cpu_brand = monitor
        .system
        .cpus()
        .first()
        .map(|c| c.brand().to_string())
        .unwrap_or_else(|| "Unknown CPU".to_string());
    let cpu_usage = monitor.system.global_cpu_info().cpu_usage();
    let cpu_cores = monitor.system.cpus().len();
    let cpu_freq = monitor
        .system
        .cpus()
        .first()
        .map(|c| c.frequency())
        .unwrap_or(0);
    let cpu_temperature = monitor
        .components
        .iter()
        .find(|c| c.label().to_lowercase().contains("cpu"))
        .map(|c| c.temperature())
        .unwrap_or(0.0);

    let (gpu_name, gpu_usage, _gpu_vram, _gpu_vram_used, _gpu_driver) = get_gpu_info();

    let total_mem = monitor.system.total_memory() as f64 / 1024.0 / 1024.0 / 1024.0;
    let used_mem = monitor.system.used_memory() as f64 / 1024.0 / 1024.0 / 1024.0;
    let available_mem = total_mem - used_mem;

    // 磁盘：只保留 Windows 盘符（X:\），且非移动设备
    let mut storage_total = 0.0;
    let mut storage_available = 0.0;
    let drives: Vec<DriveInfo> = monitor
        .disks
        .iter()
        .filter_map(|disk| {
            let mount = disk.mount_point().to_string_lossy();
            let mount_str = mount.as_ref();
            if mount_str.len() >= 2 && mount_str.chars().nth(1) == Some(':') {
                let letter = mount_str.chars().next()?.to_string();
                let total = disk.total_space() as f64 / 1024.0 / 1024.0 / 1024.0;
                let available = disk.available_space() as f64 / 1024.0 / 1024.0 / 1024.0;
                let used = total - available;
                if !disk.is_removable() {
                    storage_total += total;
                    storage_available += available;
                }
                Some(DriveInfo {
                    letter,
                    name: disk.name().to_string_lossy().to_string(),
                    total_gb: total,
                    used_gb: used,
                    free_gb: available,
                })
            } else {
                None
            }
        })
        .collect();

    let network_interfaces: Vec<NetworkInterfaceInfo> = monitor
        .networks
        .iter()
        .map(|(name, data)| NetworkInterfaceInfo {
            name: name.to_string(),
            mac_address: data.mac_address().to_string(),
            is_up: true,
            rx_bytes: data.total_received(),
            tx_bytes: data.total_transmitted(),
        })
        .collect();

    let ipv4 = get_local_ipv4();
    let mac = get_primary_mac(&monitor.networks);
    let gpu_list = get_gpu_list();

    Ok(SystemOverview {
        os_name,
        os_short,
        os_version,
        kernel_version,
        cpu_brand,
        cpu_usage,
        cpu_core_count: cpu_cores,
        cpu_freq_mhz: cpu_freq,
        cpu_temperature,
        gpu_name,
        gpu_usage,
        total_memory_gb: total_mem,
        used_memory_gb: used_mem,
        available_memory_gb: available_mem,
        drives,
        network_interfaces,
        storage_total_gb: storage_total,
        storage_available_gb: storage_available,
        gpu_list,
        ipv4_address: ipv4,
        mac_address: mac,
    })
}

#[tauri::command]
fn get_cpu_details() -> Result<CpuDetails, String> {
    let mut monitor = MONITOR.lock().map_err(|e| e.to_string())?;
    monitor.system.refresh_all();

    let brand = monitor
        .system
        .cpus()
        .first()
        .map(|c| c.brand().to_string())
        .unwrap_or_else(|| "Unknown".to_string());
    let global_usage = monitor.system.global_cpu_info().cpu_usage();
    let core_count = monitor.system.cpus().len();
    let physical_cores = monitor.system.physical_core_count().unwrap_or(core_count);
    let freq = monitor
        .system
        .cpus()
        .first()
        .map(|c| c.frequency())
        .unwrap_or(0);
    let per_core: Vec<f32> = monitor.system.cpus().iter().map(|c| c.cpu_usage()).collect();
    let temperature = monitor
        .components
        .iter()
        .find(|c| c.label().to_lowercase().contains("cpu"))
        .map(|c| c.temperature())
        .unwrap_or(0.0);

    Ok(CpuDetails {
        brand,
        global_usage,
        core_count,
        physical_core_count: physical_cores,
        frequency_mhz: freq,
        temperature,
        per_core_usages: per_core,
    })
}

#[tauri::command]
fn get_gpu_details() -> Result<GpuDetails, String> {
    let (name, usage, vram_total, vram_used, driver) = get_gpu_info();
    Ok(GpuDetails {
        name,
        usage,
        memory_total_mb: vram_total,
        memory_used_mb: vram_used,
        driver_version: driver,
    })
}

#[tauri::command]
fn get_network_details() -> Result<NetworkDetails, String> {
    let mut monitor = MONITOR.lock().map_err(|e| e.to_string())?;
    monitor.networks.refresh();

    let now = Instant::now();
    let elapsed = now.duration_since(monitor.last_update).as_secs_f64().max(0.1);

    let (current_rx, current_tx) = calc_network_totals(&monitor.networks);

    let download_speed =
        (current_rx.saturating_sub(monitor.last_network_rx)) as f64 / elapsed / 1024.0 / 1024.0;
    let upload_speed =
        (current_tx.saturating_sub(monitor.last_network_tx)) as f64 / elapsed / 1024.0 / 1024.0;

    monitor.last_network_rx = current_rx;
    monitor.last_network_tx = current_tx;
    monitor.last_update = now;

    let interfaces: Vec<NetworkInterfaceInfo> = monitor
        .networks
        .iter()
        .map(|(name, data)| NetworkInterfaceInfo {
            name: name.to_string(),
            mac_address: data.mac_address().to_string(),
            is_up: true,
            rx_bytes: data.total_received(),
            tx_bytes: data.total_transmitted(),
        })
        .collect();

    let wifi = get_wifi_name();

    Ok(NetworkDetails {
        interfaces,
        upload_speed_mbps: upload_speed,
        download_speed_mbps: download_speed,
        wifi_name: wifi,
    })
}

#[tauri::command]
fn get_network_interfaces() -> Result<Vec<NetworkInterfaceInfo>, String> {
    let mut monitor = MONITOR.lock().map_err(|e| e.to_string())?;
    monitor.networks.refresh();

    let interfaces: Vec<NetworkInterfaceInfo> = monitor
        .networks
        .iter()
        .map(|(name, data)| NetworkInterfaceInfo {
            name: name.to_string(),
            mac_address: data.mac_address().to_string(),
            is_up: true,
            rx_bytes: data.total_received(),
            tx_bytes: data.total_transmitted(),
        })
        .collect();

    Ok(interfaces)
}

#[tauri::command]
fn toggle_network_interface(name: &str, enabled: bool) -> Result<(), String> {
    #[cfg(windows)]
    {
        let status = if enabled { "enabled" } else { "disabled" };
        let output = std::process::Command::new("netsh")
            .args([
                "interface",
                "set",
                "interface",
                &format!("name=\"{}\"", name),
                &format!("admin={}", status),
            ])
            .output()
            .map_err(|e| format!("执行失败: {}", e))?;

        if output.status.success() {
            Ok(())
        } else {
            let stderr = String::from_utf8_lossy(&output.stderr);
            if stderr.is_empty() {
                let stdout = String::from_utf8_lossy(&output.stdout);
                Err(format!("netsh 返回错误: {}", stdout))
            } else {
                Err(stderr.to_string())
            }
        }
    }
    #[cfg(not(windows))]
    {
        Err("仅 Windows 平台支持".to_string())
    }
}

#[tauri::command]
fn open_drive(letter: &str) -> Result<(), String> {
    #[cfg(windows)]
    {
        std::process::Command::new("explorer")
            .arg(format!("{}:\\", letter))
            .spawn()
            .map_err(|e| format!("打开盘符失败: {}", e))?;
        Ok(())
    }
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(format!("/Volumes/{}", letter))
            .spawn()
            .map_err(|e| format!("打开盘符失败: {}", e))?;
        Ok(())
    }
    #[cfg(not(any(windows, target_os = "macos")))]
    {
        Err("不支持的平台".to_string())
    }
}

#[tauri::command]
fn open_storage() -> Result<(), String> {
    #[cfg(windows)]
    {
        std::process::Command::new("explorer")
            .arg("shell:MyComputerFolder")
            .spawn()
            .map_err(|e| format!("打开失败: {}", e))?;
        Ok(())
    }
    #[cfg(not(windows))]
    {
        Err("不支持的平台".to_string())
    }
}

#[tauri::command]
fn open_qq(qq: &str) -> Result<(), String> {
    #[cfg(windows)]
    {
        std::process::Command::new("cmd")
            .args(["/C", "start", &format!("tencent://message/?uin={}", qq)])
            .spawn()
            .map_err(|e| format!("打开QQ失败: {}", e))?;
        Ok(())
    }
    #[cfg(not(windows))]
    {
        Err("不支持的平台".to_string())
    }
}

#[tauri::command]
fn get_app_dir(app: tauri::AppHandle) -> Result<String, String> {
    app.path()
        .app_local_data_dir()
        .map(|p| p.to_string_lossy().to_string())
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn select_folder(app: tauri::AppHandle, _default_path: Option<String>) -> Result<Option<String>, String> {
    let result = app.dialog().file().blocking_pick_folder();
    Ok(result.map(|p| p.to_string()))
}

// ============ Main ============
fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_sql::Builder::default().build())
        .plugin(tauri_plugin_store::Builder::default().build())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            greet,
            get_app_version,
            get_app_info,
            get_system_overview,
            get_cpu_details,
            get_gpu_details,
            get_network_details,
            get_network_interfaces,
            toggle_network_interface,
            open_drive,
            open_storage,
            open_qq,
            refresh_acrylic,
            get_app_dir,
            select_folder,
        ])
        .setup(|app| {
            // 创建系统托盘图标与右键菜单
            if let Some(icon) = app.default_window_icon() {
                let show_i = MenuItem::with_id(app, "show", "工作台", true, None::<&str>)?;
                let settings_i = MenuItem::with_id(app, "settings", "设置", true, None::<&str>)?;
                let quit_i = MenuItem::with_id(app, "quit", "退出", true, None::<&str>)?;
                let menu = Menu::with_items(
                    app,
                    &[
                        &show_i,
                        &PredefinedMenuItem::separator(app)?,
                        &settings_i,
                        &PredefinedMenuItem::separator(app)?,
                        &quit_i,
                    ],
                )?;

                TrayIconBuilder::with_id("main-tray")
                    .icon(icon.clone())
                    .tooltip("飞云工作台")
                    .menu(&menu)
                    .on_menu_event(|app, event| {
                        match event.id.as_ref() {
                            "show" => {
                                if let Some(window) = app.get_webview_window("main") {
                                    let _ = window.unminimize();
                                    let _ = window.show();
                                    let _ = window.set_focus();
                                }
                            }
                            "settings" => {
                                if let Some(window) = app.get_webview_window("main") {
                                    let _ = window.emit("open-settings", ());
                                    let _ = window.unminimize();
                                    let _ = window.show();
                                    let _ = window.set_focus();
                                }
                            }
                            "quit" => {
                                app.exit(0);
                            }
                            _ => {}
                        }
                    })
                    .on_tray_icon_event(|tray, event| {
                        if let tauri::tray::TrayIconEvent::Click {
                            button: tauri::tray::MouseButton::Left,
                            button_state: tauri::tray::MouseButtonState::Up,
                            ..
                        } = event
                        {
                            if let Some(window) = tray.app_handle().get_webview_window("main") {
                                let _ = window.unminimize();
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                    })
                    .build(app)?;
            }

            // 修复 Windows acrylic 效果初始显示桌面壁纸快照的问题：
            // DWM 在窗口首次创建时 acrylic 模糊层可能捕获静态壁纸而非实时桌面内容。
            // 延迟 200ms 显示窗口，确保 DWM 完成正确的桌面合成。
            #[cfg(windows)]
            {
                let win = app.get_webview_window("main").unwrap();
                let win_clone = win.clone();
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_millis(200));
                    let _ = win_clone.show();
                    let _ = win_clone.set_focus();
                });
            }
            #[cfg(not(windows))]
            {
                let _ = app.get_webview_window("main").unwrap().show();
            }

            #[cfg(debug_assertions)]
            {
                let window = app.get_webview_window("main").unwrap();
                window.open_devtools();
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
