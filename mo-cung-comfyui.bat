@echo off
chcp 65001 >nul
cd /d "%~dp0"
where py >nul 2>nul && (py -3 mo-cung-comfyui.py %* & goto end)
where python >nul 2>nul && (python mo-cung-comfyui.py %* & goto end)
echo Can Python 3 de noi voi ComfyUI. Cac cong cu khac van dung duoc khi mo index.html.
:end
pause
