/* Configuração de implantação.
 * Supabase (recomendado): supabaseUrl + supabaseKey (chave PUBLICÁVEL: ela é feita para ficar no app; a proteção
 * dos dados é a regra do banco, não esta chave).
 * Vazio = sincronização pela internet desligada; a sincronização por arquivo continua funcionando. */
window.CA_BUILD = Object.assign({ serverUrl: '', supabaseUrl: 'https://iknzbzicsehyvnzzgukx.supabase.co', supabaseKey: 'sb_publishable_chWmFluWGvvCdNbB9ZjJjQ_HuxWIV6k', vapidPublic: 'BGoGR-kXIqSx6bV5PwLbizcEV7-hxxAVG_sTbRJXwKdHkPnbvjDkvh6kUbTzrd2MGKbPPbgVvfoZ0ks4RjbnmiU' }, window.CA_BUILD || {}); // não sobrescreve valores já definidos
