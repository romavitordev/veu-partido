// o nome como as CENAS e os avisos da fase o dizem: sem a etiqueta da versão ("ELIZABETH WEBBER (OSNF)" → "ELIZABETH WEBBER")
export const storyName = (def) => (def && def.name ? def.name.replace(/ \([^)]*\)$/, '') : '');
