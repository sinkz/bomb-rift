"""Bundle the local HTML files, full video and both sets of GLBs for review."""
import json
from pathlib import Path
from struct import unpack_from
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / "shots/encore"
MODELS = ("morthos", "vulkar", "nyxara", "briarok", "fulgra", "nivor")
CLIPS = {"Idle", "Walk", "Entrance", "Attack", "Hurt", "Stagger", "Death", "Solo", "Strike", "Escape"}
HELP = """BOMB RIFT  /  GUARDIÕES EM CENA

Extraia o ZIP e abra ENCONTROS.html no Chrome. Deixe os três HTML juntos.
Clique em Ver tudo para a sessão de 4 min 07 s ou escolha um guardião.
Vulkar > Golpe e fuga mostra o pilar quebrando, a perseguição e a resposta à bomba.
Vírgula e ponto mudam um quadro de cada vez. Use 1 a 4 para trocar de capítulo.

Pause um solo, golpe ou fuga e use Comparar 3D para conferir a pose no estúdio.
Arraste o mouse para girar a câmera. H segue as mãos no solo e no golpe.
M liga o áudio. Espaço pausa. As setas avançam ou recuam 1/60 s.
Os doze GLB incluem dez animações por modelo. Os sons ficam nas páginas.
O jogo usa a coleção criada em C++26. A outra foi criada em Three.js.

Clique em Treinar e pressione Enter no atlas. O treino preserva o progresso.
Espere a voz do chefe ou pressione Espaço para pular a introdução.
No treino de golpe, espere o escudo absorver o ataque e fuja com Shift.
Quando o salto marcar o chão sob seus pés, use Espaço ao ver PLANTE!
Vire a esquina com S e D. A bomba deve estar acesa quando o chefe pousar.

As cenas são capturas dirigidas no treino, com posições, vida, ataques e
cartas preparados para a demonstração. As falas dos personagens são sintéticas.
Para assistir em um reprodutor de vídeo, use BOMB-RIFT-ENCONTROS.mp4.
"""


def check_model(path):
    data = path.read_bytes()
    magic, version, length, size, kind = unpack_from('<4sIII4s', data)
    if (magic, version, length, kind) != (b'glTF', 2, len(data), b'JSON'):
        raise ValueError(f"Invalid GLB {path}")
    info = json.loads(data[20:20+size])
    names = [a["name"] for a in info["animations"]]
    if len(names) != len(CLIPS) or set(names) != CLIPS:
        raise ValueError(f"Missing animation in {path}")


def bundle():
    files = {name: ROOT / 'standalone' / name for name in
             ('ENCONTROS.html', 'BOMB-RIFT.html', 'MODELOS-3D.html')}
    video = WORK / 'BOMB-RIFT-ENCONTROS.mp4'
    for label, source in [('C++26', 'lab/models'), ('Three.js', 'shots/cpp26/three')]:
        for name in MODELS:
            path = ROOT / source / (name+'.glb')
            check_model(path)
            files['Modelos/'+label+'/'+path.name] = path
    result = WORK / 'BOMB-RIFT-Revisao.zip'
    with TemporaryDirectory(dir=WORK) as folder:
        path = Path(folder) / result.name
        with ZipFile(path, 'w', compression=ZIP_DEFLATED, compresslevel=4) as z:
            z.writestr('LEIA-ME.txt', HELP.encode('utf-8-sig'))
            for name, source in files.items():
                z.write(source, name)
            z.write(video, video.name, compress_type=ZIP_STORED)
        with ZipFile(path) as z:
            failed = z.testzip()
            if failed:
                raise ValueError(f'Invalid archive member {failed}')
        path.replace(result)
    print(result, round(result.stat().st_size/1e6, 2), 'MB')


if __name__ == '__main__':
    bundle()
