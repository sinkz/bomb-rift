"""Bundle the four local players, full video and both sets of GLBs for review."""
import argparse
import hashlib
import json
import os
import subprocess
import sys
import time
from pathlib import Path
from struct import unpack_from
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / "shots/encore"
MODELS = ("morthos", "vulkar", "nyxara", "briarok", "fulgra", "nivor")
CLIPS = {"Idle", "Walk", "Entrance", "Attack", "Hurt", "Stagger", "Death", "Solo", "Strike", "Escape"}
HERO = {"Idle", "Run", "Dash", "Plant", "Block", "Hurt", "Cheer", "Salute", "Death"}
CHAMPIONS = ("bronzo", "fusel", "nacar", "urze", "voltis", "serac")
MINI = (CLIPS - {"Solo", "Strike", "Escape"}) | {"Leap", "Echo"}
HORDE = ("slime", "ember", "beetle", "wisp", "spore", "weaver", "oracle", "mimic")
MOB = {"Idle", "Walk", "Cast", "Strike", "Hurt"}
HELP = """BOMB RIFT  /  GUARDIÕES EM CENA

Extraia o ZIP e abra ENCONTROS.html no Chrome. Deixe os quatro HTML juntos.
Clique em Ver tudo para a sessão de 4 min 19 s ou escolha um guardião.
Vulkar > Golpe e fuga mostra o pilar quebrando, a perseguição e a resposta à bomba.
Vírgula e ponto mudam um quadro de cada vez. Use 1 a 4 para trocar de capítulo.

Abra ELENCO-3D.html para explorar os 21 personagens e as 164 animações do jogo.
No Camarim, use as setas para trocar de modelo e escolha a animação à direita.
Arraste para girar. Aproxime com a roda do mouse ou com dois dedos.
Em Horda, Ver na arena mostra a carta, o pulso e a esquiva de cada criatura.
Treinar Frenesi abre o bestiário. Pressione Enter e escolha uma carta.
Atraia a horda para as marcas. Uma esquiva perfeita recupera o escudo e a esquiva.

Pause um solo, golpe ou fuga e use Comparar 3D para conferir a pose no estúdio.
Arraste o mouse para girar a câmera. H segue as mãos no solo e no golpe.
M liga o áudio. Espaço pausa. As setas avançam ou recuam 1/60 s.
Os sons ficam nas páginas. O jogo usa a coleção criada em C++26, renderizada
em Three.js. A pasta Three.js inclui seis alternativas para comparação.

Clique em Treinar e pressione Enter no atlas. O treino preserva o progresso.
Espere a voz do chefe ou pressione Espaço para pular a introdução.
No treino de golpe, espere o escudo absorver o ataque e fuja com Shift.
Quando o salto marcar o chão sob seus pés, use Espaço ao ver PLANTE!
Vire a esquina com S e D. A bomba deve estar acesa quando o chefe pousar.

No treino de Eco, interrompa o primeiro salto ou atravesse a segunda marca
com Shift quando aparecer AGORA! O minichefe fica atordoado por dois segundos.
Na campanha, vença o duelo de cada mundo para usar o troféu no capacete.
Equipe os troféus no Refúgio, em Visual. O Camarim permite provar todos.

As cenas são capturas dirigidas no treino, com posições, vida, ataques e
cartas preparados para a demonstração. As falas dos personagens são sintéticas.
Para assistir em um reprodutor de vídeo, use BOMB-RIFT-ENCONTROS.mp4.
"""


def check_model(path, clips=CLIPS):
    data = path.read_bytes()
    magic, version, length, size, kind = unpack_from('<4sIII4s', data)
    if (magic, version, length, kind) != (b'glTF', 2, len(data), b'JSON'):
        raise ValueError(f"Invalid GLB {path}")
    info = json.loads(data[20:20+size])
    names = [a["name"] for a in info["animations"]]
    if len(names) != len(clips) or set(names) != clips:
        raise ValueError(f"Missing animation in {path}")


def audit(archive, dest, files):
    # Test the extracted files in a folder whose name includes both an
    # accent and a space. All links must be relative to this directory.
    archive.extractall(dest)
    def digest(path):
        with path.open('rb') as stream:
            return hashlib.file_digest(stream,'sha256').digest()
    for name, src in files.items():
        assert digest(dest/name)==digest(src), name
    assert (dest/'LEIA-ME.txt').read_bytes()==HELP.encode('utf-8-sig')
    print('Verified 33 extracted files',flush=True)
    for script,flags in [('lab/cast/verify.py',[]), ('scripts/encounters/verify.py',['--report','--combat'])]:
        subprocess.run([sys.executable,'-B','-u',ROOT/script,'--dir',dest,*flags],check=True)


def install_archive(path, result):
    # An open ZIP preview or a file scan can briefly block a replacement
    # on Windows. Keep the last playable package intact while retrying.
    for delay in (.1, .2, .4, .8, 1.6, None):
        try:
            path.replace(result)
            return
        except PermissionError as exc:
            if getattr(exc, 'winerror', None) not in (5, 32, 33):
                raise
            if delay is None:
                break
            time.sleep(delay)

    # A Windows reader with FILE_SHARE_DELETE permits renaming the old
    # file, but cannot stay open across MoveFileEx(REPLACE_EXISTING).
    # Keep both copies out of the scratch directory until the swap succeeds.
    pending = result.with_name(f'{result.stem}-{path.parent.name}{result.suffix}')
    previous = pending.with_suffix('.previous.zip')
    path.rename(pending)
    try:
        if result.exists():
            if not result.is_file() or not os.access(result, os.W_OK):
                raise PermissionError(result)
            result.rename(previous)
        try:
            pending.rename(result)
        except BaseException:
            if previous.exists() and not result.exists():
                previous.rename(result)
            raise
    except OSError as exc:
        raise OSError(f'Cannot replace {result}. Verified copy saved to {pending}') from exc
    try:
        previous.unlink(missing_ok=True)
    except PermissionError:
        print('Previous archive still in use:', previous, flush=True)


def bundle(verify=False):
    files = {name: ROOT / 'standalone' / name for name in
             ('ENCONTROS.html', 'BOMB-RIFT.html', 'MODELOS-3D.html', 'ELENCO-3D.html')}
    video = WORK / 'BOMB-RIFT-ENCONTROS.mp4'
    for label, source in [('C++26', 'lab/models'), ('Three.js', 'shots/cpp26/three')]:
        for name in MODELS:
            path = ROOT / source / (name+'.glb')
            check_model(path)
            files['Modelos/'+label+'/'+path.name] = path
    roster = {'spark':HERO, **dict.fromkeys(CHAMPIONS,MINI), **dict.fromkeys(HORDE,MOB)}
    roster['mimic'] = MOB | {'Disguise'}
    assert sum(map(len,roster.values())) + len(MODELS)*len(CLIPS)==164
    for name, clips in roster.items():
        path=ROOT/'src/assets/cast'/(name+'.glb')
        check_model(path,clips)
        files['Modelos/C++26/'+path.name]=path
    result = WORK / 'BOMB-RIFT-Revisao.zip'
    with TemporaryDirectory(dir=WORK) as folder:
        path = Path(folder) / result.name
        with ZipFile(path, 'w', compression=ZIP_DEFLATED, compresslevel=4) as z:
            z.writestr('LEIA-ME.txt', HELP.encode('utf-8-sig'))
            for name, source in files.items():
                z.write(source, name)
            z.write(video, video.name, compress_type=ZIP_STORED)
        with ZipFile(path) as z:
            assert len(z.namelist()) == 33
            assert set(z.namelist())==set(files)|{video.name,'LEIA-ME.txt'}
            failed = z.testzip()
            if failed:
                raise ValueError(f'Invalid archive member {failed}')
            if verify:
                audit(z,Path(folder)/'Bomb Rift - Revisão',{**files,video.name:video})
        install_archive(path, result)
    print(result, round(result.stat().st_size/1e6, 2), 'MB')


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verify',action='store_true',help='Also try the extracted gallery, report and game offline.')
    bundle(parser.parse_args().verify)
