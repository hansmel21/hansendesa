@echo off
del /f /q "D:\Endesa\.git\index.lock" 2>nul
del /f /q "D:\Endesa\.git\HEAD.lock" 2>nul
cd /d D:\Endesa
git add -A
git commit -m "feat: Layers 3-9 complete — playoffs, relegation, scouting, recruiting, LEB Oro, trades, finances; fix RecruitingScreen blank page"
git push
pause
