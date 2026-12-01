; NSIS 安装钩子：将默认安装目录的最后一级从"飞云工作台"替换为"FyWork"
; 仅当路径末尾文件夹名为"飞云工作台"时才修改，保留用户选择的其他自定义路径

${GetParent}

!macro NSIS_HOOK_PREINSTALL
  ; 获取"飞云工作台"的字符长度（UTF-8 中每个汉字 3 字节，但 NSIS 按字符计数）
  StrLen $R0 "飞云工作台"
  IntOp $R0 $R0 * -1
  ; 从 $INSTDIR 末尾截取对应长度
  StrCpy $R1 $INSTDIR $R0
  ${If} $R1 == "飞云工作台"
    ${GetParent} $R2 $INSTDIR
    StrCpy $INSTDIR "$R2\FyWork"
  ${EndIf}
!macroend
