Set WshShell = CreateObject("WScript.Shell")
' Chạy node server ngầm 100% không hiện cửa sổ CMD đen (Style Sư Phụ JCT)
WshShell.Run "cmd /c node serve_app.cjs", 0, False
WScript.Sleep 1200
WshShell.Run "http://localhost:5174"
