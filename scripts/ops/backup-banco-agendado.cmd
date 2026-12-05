@echo off
rem F-401: backup diario do banco para o R2 (agendado pelo Windows as 03:00)
cd /d "%~dp0..\.."
"C:\Program Files\nodejs\node.exe" scripts\ops\backup-banco.mjs >> "%TEMP%\sobremidia-backup-banco.log" 2>&1
