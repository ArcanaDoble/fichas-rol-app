@echo off
setlocal
title Velada - Tutorial de Bran en el movil
cd /d "%~dp0..\.."
python -u -B "services\patio-de-ceniza\velada_movil.py" --bran --horas 5
echo.
pause
