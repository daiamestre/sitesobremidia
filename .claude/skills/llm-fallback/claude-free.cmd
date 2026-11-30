@echo off
rem SOBRE MIDIA - botao do Claude GRATIS (LLMs gratis via roteador local).
rem Duplo-clique: sobe o roteador, aponta o Claude pra ele e abre o Claude gratis.
title Claude GRATIS - SOBRE MIDIA
cd /d "%~dp0..\..\.."
powershell -NoExit -ExecutionPolicy Bypass -Command ". .\.claude\skills\llm-fallback\ligar.ps1; claude"
