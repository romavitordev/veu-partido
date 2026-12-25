"""
Roda um char_*.py DENTRO do Blender ao vivo (Blender MCP), como manda a regra do dono: "todos novos modelos devem ser
feitos via mcp" — o build.mjs em segundo plano sozinho não vale, porque ninguém olha o resultado antes de exportar.

Uso pelo MCP (mcp__blender__execute_blender_code):
    import runpy; runpy.run_path(r'C:/Users/Vitor/veu-partido/tools/blender/mcp_run.py', run_name='__main__',
                                 init_globals={'CHAR': 'caito'})
Depois: mcp__blender__look (front/back/three_quarter/left em shading 'material'; de perto na cabeça para o cabelo),
comparar com as artes oficiais, corrigir o script e rodar de novo. O .glb sai em public/models/<id>.glb.

- NÃO usa lib.reset() (read_factory_settings derruba o add-on do MCP): só apaga objetos e dados.
- Recarrega sculpt_lib/calisto_hair (mudanças nas bibliotecas valem sem reiniciar o Blender).
- Pinta os materiais com a cor `preview` (as texturas são aplicadas pelo jogo; no Blender elas ficam brancas).
"""
import subprocess, sys, runpy, importlib, io, contextlib
import bpy

D = r'C:/Users/Vitor/veu-partido/tools/blender'
if D not in sys.path:
    sys.path.insert(0, D)
import lib


def soft_reset():
    for coll in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.armatures, bpy.data.actions,
                 bpy.data.curves, bpy.data.metaballs, bpy.data.images):
        for x in list(coll):
            try:
                coll.remove(x)
            except Exception:
                pass


def run(char):
    lib.reset = soft_reset
    for m in ('sculpt_lib', 'calisto_hair', 'liz_common'):
        if m in sys.modules:
            importlib.reload(sys.modules[m])
    sys.argv = ['blender', '--', rf'C:/Users/Vitor/veu-partido/public/models/{char}.glb']
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        runpy.run_path(f'{D}/char_{char}.py', run_name='__main__')
    for m in bpy.data.materials:
        c = m.get('preview')
        if c and m.node_tree:
            n = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if n:
                h = c.lstrip('#')
                n.inputs['Base Color'].default_value = (*[(int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)], 1)
    for o in bpy.data.objects:  # as peças trocáveis (orelhas do Ódio, rosto sem máscara…) escondidas na conferência
        if o.name.startswith('prop_'):
            o.hide_set(True)
    # comprime como o build.mjs faz (sem isto o .glb sai 2 a 3 vezes maior)
    r = subprocess.run(['node', 'tools/optimize-glb.mjs', sys.argv[2]], cwd='C:/Users/Vitor/veu-partido', capture_output=True, text=True, encoding='utf-8', creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    buf.write('\n' + (('EXPORT comprimido: ' + r.stdout.strip().splitlines()[0]) if r.returncode == 0 else 'error ao comprimir: ' + r.stderr[-300:]))
    out = [l for l in buf.getvalue().splitlines() if 'EXPORT' in l or 'rror' in l]
    print('\n'.join(out[:8]))


if __name__ == '__main__':
    run(globals().get('CHAR') or sys.argv[-1])
