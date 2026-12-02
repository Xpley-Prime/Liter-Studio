!include "nsDialogs.nsh"
!include "LogicLib.nsh"
!include "FileFunc.nsh"

!ifndef BUILD_UNINSTALLER
Var AssocTer
Var AssocProject
Var AssocAddon
!endif

!macro LiterCheck EXT VAR LABEL Y
  ${NSD_CreateCheckbox} 0 ${Y}u 100% 14u "${LABEL}"
  Pop ${VAR}
  ReadRegStr $0 SHCTX "Software\LiterStudio\Associations" "${EXT}"
  ${If} $0 != "0"
    ${NSD_Check} ${VAR}
  ${EndIf}
!macroend

!ifndef BUILD_UNINSTALLER
!macro customPageAfterChangeDir
Function literAssociationsPage
  !insertmacro MUI_HEADER_TEXT "Файлы Литера" "Выберите типы файлов для открытия в Liter Studio."
  nsDialogs::Create 1018
  Pop $0
  ${If} $0 == error
    Abort
  ${EndIf}
  !insertmacro LiterCheck "ter" $AssocTer "Скрипты (.ter)" 8
  !insertmacro LiterCheck "terproj" $AssocProject "Проекты (.terproj)" 30
  !insertmacro LiterCheck "teraddon" $AssocAddon "Пакеты аддонов (.teraddon)" 52
  nsDialogs::Show
FunctionEnd
Function literAssociationsLeave
  ${NSD_GetState} $AssocTer $AssocTer
  ${NSD_GetState} $AssocProject $AssocProject
  ${NSD_GetState} $AssocAddon $AssocAddon
FunctionEnd
  Page custom literAssociationsPage literAssociationsLeave
!macroend
!endif

; NSIS /ifempty only checks for subkeys. Keep keys containing another
; application's values, including an unnamed default with an empty name.
!macro LiterDeleteUnusedKey KEY
  ClearErrors
  ReadRegStr $1 SHCTX "${KEY}" ""
  ${If} ${Errors}
    ClearErrors
    EnumRegValue $1 SHCTX "${KEY}" 0
    ${If} ${Errors}
      ClearErrors
      DeleteRegKey /ifempty SHCTX "${KEY}"
    ${EndIf}
  ${EndIf}
  ClearErrors
!macroend

!macro LiterRemove EXT PROG
  ReadRegStr $0 SHCTX "Software\Classes\.${EXT}" ""
  ${If} $0 == "${PROG}"
    DeleteRegValue SHCTX "Software\Classes\.${EXT}" ""
  ${EndIf}
  DeleteRegValue SHCTX "Software\Classes\.${EXT}\OpenWithProgids" "${PROG}"
  !insertmacro LiterDeleteUnusedKey "Software\Classes\.${EXT}\OpenWithProgids"
  !insertmacro LiterDeleteUnusedKey "Software\Classes\.${EXT}"
  DeleteRegKey SHCTX "Software\Classes\${PROG}"
  DeleteRegValue SHCTX "Software\LiterStudio\Capabilities\FileAssociations" ".${EXT}"
!macroend

!macro LiterRegister EXT PROG LABEL FLAG
  ${If} ${FLAG} == 1
    WriteRegStr SHCTX "Software\LiterStudio\Associations" "${EXT}" "1"
    WriteRegStr SHCTX "Software\Classes\${PROG}" "" "${LABEL}"
    WriteRegStr SHCTX "Software\Classes\${PROG}\DefaultIcon" "" '"$INSTDIR\resources\file-icons\${EXT}.ico",0'
    WriteRegStr SHCTX "Software\Classes\${PROG}\shell\open\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
    WriteRegStr SHCTX "Software\Classes\.${EXT}\OpenWithProgids" "${PROG}" ""
    WriteRegStr SHCTX "Software\LiterStudio\Capabilities\FileAssociations" ".${EXT}" "${PROG}"
    ReadRegStr $0 HKCR ".${EXT}" ""
    ${If} $0 == ""
      WriteRegStr SHCTX "Software\Classes\.${EXT}" "" "${PROG}"
    ${EndIf}
  ${Else}
    !insertmacro LiterRemove "${EXT}" "${PROG}"
    WriteRegStr SHCTX "Software\LiterStudio\Associations" "${EXT}" "0"
  ${EndIf}
!macroend

!macro customInstall
  ${If} ${Silent}
    ReadRegStr $AssocTer SHCTX "Software\LiterStudio\Associations" "ter"
    ReadRegStr $AssocProject SHCTX "Software\LiterStudio\Associations" "terproj"
    ReadRegStr $AssocAddon SHCTX "Software\LiterStudio\Associations" "teraddon"
    ${GetParameters} $R0
    ClearErrors
    ${GetOptions} $R0 "/LITER-FILE-TYPES" $R1
    ${IfNot} ${Errors}
      StrCpy $AssocTer 1
      StrCpy $AssocProject 1
      StrCpy $AssocAddon 1
    ${EndIf}
    ClearErrors
  ${EndIf}
  !insertmacro LiterRegister "ter" "LiterStudio.Script" "Скрипт Литера" $AssocTer
  !insertmacro LiterRegister "terproj" "LiterStudio.Project" "Проект Liter Studio" $AssocProject
  !insertmacro LiterRegister "teraddon" "LiterStudio.Addon" "Аддон Liter Studio" $AssocAddon
  ${If} $AssocTer == 1
  ${OrIf} $AssocProject == 1
  ${OrIf} $AssocAddon == 1
    WriteRegStr SHCTX "Software\LiterStudio\Capabilities" "ApplicationName" "Liter Studio"
    WriteRegStr SHCTX "Software\LiterStudio\Capabilities" "ApplicationDescription" "Редактор проектов и скриптов Литера"
    WriteRegStr SHCTX "Software\RegisteredApplications" "Liter Studio" "Software\LiterStudio\Capabilities"
  ${Else}
    DeleteRegValue SHCTX "Software\RegisteredApplications" "Liter Studio"
    DeleteRegKey SHCTX "Software\LiterStudio\Capabilities"
  ${EndIf}
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend

!macro customUnInstall
  ${IfNot} ${isUpdated}
    !insertmacro LiterRemove "ter" "LiterStudio.Script"
    !insertmacro LiterRemove "terproj" "LiterStudio.Project"
    !insertmacro LiterRemove "teraddon" "LiterStudio.Addon"
    DeleteRegValue SHCTX "Software\RegisteredApplications" "Liter Studio"
    DeleteRegKey SHCTX "Software\LiterStudio\Capabilities"
    DeleteRegKey SHCTX "Software\LiterStudio\Associations"
    !insertmacro LiterDeleteUnusedKey "Software\LiterStudio"
    System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
  ${EndIf}
!macroend
