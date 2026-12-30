Option Explicit
Dim fso, WshShell, scriptDir
Set fso = CreateObject("Scripting.FileSystemObject")
Set WshShell = CreateObject("WScript.Shell")
scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
WshShell.CurrentDirectory = scriptDir
' Chay node server ngam 100% khong hien cua so CMD den (bind 127.0.0.1:5174)
WshShell.Run "node """ & scriptDir & "\serve_app.cjs""", 0, False
WScript.Sleep 1200
WshShell.Run "http://127.0.0.1:5174"
