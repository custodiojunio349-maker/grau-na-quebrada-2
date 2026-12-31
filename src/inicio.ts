import { liga } from './main';
import { Progresso } from './progresso';
import { carregaMoto, carregaTodas } from './modelos/arquivos';
import { carregaCarros } from './modelos/carros3d';

/* Primeiro a sua moto (e a da figurinha do botão de grau); o jogo abre e as outras vão baixando enquanto você está no menu. */
const tela = document.querySelector('#inicio')!, txt = tela.querySelector<HTMLElement>('#carrega span')!, barra = tela.querySelector<HTMLElement>('#barra i')!, cidade = txt.textContent!;
async function abre() {
  tela.classList.add('monta'); txt.textContent = 'Carregando as motos…'; let k = 0; const conta = () => { barra.style.transform = `scaleX(${++k / 3})`; }; conta();
  try { await Promise.all([carregaMoto(new Progresso().d.moto).then(conta), carregaMoto('carcara').then(conta)]); liga(); tela.classList.remove('monta'); txt.textContent = cidade; barra.style.transform = 'scaleX(0)'; carregaCarros().then(() => carregaTodas(true)).catch(() => { /* tenta de novo ao começar */ }); }
  catch (e) { console.error(e); txt.innerHTML = 'A internet falhou. <button id="deNovo">Tentar de novo</button>'; tela.querySelector<HTMLElement>('#deNovo')!.onclick = () => void abre(); }
}
void abre();
