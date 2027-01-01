@echo off
rem  Clique duas vezes neste arquivo para abrir o Buscador de Empresas.
rem  Ele procura o Node.js neste computador e liga o programa.
rem  Os textos estao sem acento de proposito: a janela preta do Windows pode trocar as letras.

setlocal
title Buscador de Empresas
cd /d "%~dp0"

if not exist "codigo\iniciar.mjs" goto falta_extrair

set "NODE=node"
"%NODE%" --version >nul 2>nul
if errorlevel 1 set "NODE=%ProgramFiles%\nodejs\node.exe"
"%NODE%" --version >nul 2>nul
if errorlevel 1 goto falta_node
"%NODE%" -e "process.exit(parseInt(process.versions.node) < 20 ? 1 : 0)"
if errorlevel 1 goto node_antigo

"%NODE%" "codigo\iniciar.mjs"
if errorlevel 1 goto deu_erro
exit /b 0

:falta_extrair
echo.
echo   Falta extrair o arquivo ZIP.
echo.
echo   1. Feche esta janela.
echo   2. Clique com o lado direito do mouse no arquivo ZIP.
echo   3. Escolha "Extrair tudo" e depois "Extrair".
echo   4. Entre na pasta nova e abra o Iniciar de novo.
goto espera

:falta_node
echo.
echo   Falta instalar o Node.js, o programa gratuito que faz este aqui funcionar.
goto como_instalar

:node_antigo
echo.
echo   O Node.js deste computador ficou velho e precisa ser atualizado.

:como_instalar
echo.
echo   1. O site do Node.js vai abrir agora no navegador.
echo      Se demorar, digite:  nodejs.org/pt-br/download
echo   2. Clique em "Instalador Windows (.msi)" e abra o arquivo baixado.
echo   3. Clique em "Next" em cada tela e, no final, em "Finish".
echo   4. Feche esta janela e abra o Iniciar de novo.
start "" "https://nodejs.org/pt-br/download"
goto espera

:deu_erro
echo.
echo   O programa parou. O motivo aparece logo acima.
echo   Se precisar de ajuda, tire uma foto desta janela.

:espera
echo.
pause
exit /b 1
