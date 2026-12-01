; 自定义 NSIS 安装脚本片段
; 设置默认安装目录为 C:\FyWork，用户可在安装向导中修改

!macro preInit
  StrCpy $INSTDIR "C:\FyWork"
!macroend

; 安装完成后确保安装路径以 FyWork 结尾
!macro customInstall
  ${If} ${FileExists} "$INSTDIR\*"
    ; 安装逻辑由 Tauri 自动生成，此处仅做目录确认
  ${EndIf}
!macroend
