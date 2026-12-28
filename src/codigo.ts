/**
 * Código que libera o painel do Admin. O código em si não fica aqui: só a "digital" dele,
 * que não dá pra ler de volta. Pra trocar: node ferramentas/codigo_admin.mjs NOVO-CODIGO
 */
const DIGITAL = '6ba44d5fba2c9ba6910ad8318e502e1b0f9b45154f650e39f5a03c895a51d1dd', SAL = 'grau-na-quebrada-admin-1', VOLTAS = 250000, CHAVE = 'grau-na-quebrada-liberado';
async function digital(c: string) { const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(c.toUpperCase().replace(/[^A-Z0-9]/g, '')), 'PBKDF2', false, ['deriveBits']), b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode(SAL), iterations: VOLTAS }, k, 256); return [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join(''); }
/** confere o código digitado e, se bater, lembra neste aparelho */
export async function confereCodigo(c: string) { try { if (await digital(c) !== DIGITAL) return false; try { localStorage.setItem(CHAVE, DIGITAL); } catch { /* sem armazenamento: vale só agora */ } return true; } catch { return false; } }
/** já digitou o código certo aqui antes; trocou o código, todo mundo precisa digitar o novo */
export const jaLiberado = () => { try { return localStorage.getItem(CHAVE) === DIGITAL; } catch { return false; } };
