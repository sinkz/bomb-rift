// Locations are in landscape coordinates so footsteps stay on the same tiles
// even when the camera crops the sides of the refuge on a phone.
const activities = {
  welcome: [4.2,'Tudo pronto para outra?'],
  water:   [6.2,'Cresce, pequena.'],
  birds:   [5.4,'Ei, pequenino. Pode vir!'],
  read:    [6.4,'Só mais um capítulo.'],
  sleep:   [7.2,'Só vou fechar os olhos...'],
  cheer:   [2.2,'Partiu!'],
  idle:    [3.5,'Uma pausa. Só uma.'],
};
const route = ['welcome','water','birds','read','sleep','idle'];
const games = ['birds','read','sleep','cheer'];
const between = (a,b,u) => a+(b-a)*u;
const ease = u => u*u*(3-2*u);
const garden = name => name==='water' || name==='birds';

export class CampRoutine {
  constructor() {
    this.at=0;
    this.choice=0;
    this.elapsed=0;
    this.start('welcome');
  }
  start(pose) {
    this.pose=pose;
    this.age=0;
    this.from=this.at;
    this.to=garden(pose) ? 1 : 0;
    this.travel=0;
    this.distance=Math.abs(this.to-this.from);
    this.pending=null;
    this.exit=Infinity;
    this.index=route.indexOf(pose);
  }
  invite(pose) {
    if (this.pose===pose && (this.at!==this.to || this.age<.5)) return;
    // Finish the gesture before changing props. A new tap during the
    // approach can redirect the walk without jumping to a different tile.
    if (this.reduced || this.at!==this.to || this.pose==='idle' || this.age<.12) {
      this.start(pose);
      return;
    }
    if (this.pose==='welcome' && (this.age<.35 || this.age>=2.18)) {
      this.start(pose);
      return;
    }
    this.pending=pose;
    // Shorten the outgoing gesture without skipping to a different frame.
    // The bird gets time to take off, and a jump always lands first.
    const remaining=this.pose==='cheer' ? Math.max(.25,1.32-this.age)
      : garden(this.pose) ? .63 : .36;
    this.exit=Math.min(this.exit,remaining);
  }
  next() { this.invite(games[this.choice++ % games.length]); }
  advance(dt,reduced) {
    this.reduced=reduced;
    const old=this.at;
    if (reduced) {
      if (this.pending) this.start(this.pending);
      this.at=this.to;
      this.age=this.pose==='cheer' ? .72 : 2.8;
    } else {
      this.elapsed+=dt;
      if (this.at!==this.to) {
        this.travel+=dt;
        const u=Math.min(1,this.travel/(.16+this.distance*1.53));
        this.at=u===1 ? this.to : between(this.from,this.to,ease(u));
      } else {
        this.age+=dt;
        this.exit-=dt;
        if (this.exit<=0 || this.age>=activities[this.pose][0]) {
          this.start(this.pending || route[(this.index+1)%route.length]);
        }
      }
    }
    const towards=this.to===1;
    const walking=this.at!==this.to;
    const pose=walking?'walk':this.pose;
    const [length,line]=activities[this.pose];
    const remaining=Math.min(length-this.age,this.exit*(garden(this.pose)?2:1));
    const duration=this.age+remaining;
    const thought=walking ? (towards?'Minhas flores!':'Uma pausa. Só uma.')
      : pose==='welcome' && reduced ? 'Uma pausa tranquila.'
      : pose==='sleep' && this.age>2 ? 'Zzz…' : line;
    return {
      x:between(60,48,this.at), y:between(59,70,this.at)+1.15*Math.sin(this.at*Math.PI),
      pose, walking, towards, thought, duration, age:this.age,
      time:reduced ? 0 : this.elapsed, reduced, dt,
      distance:reduced ? 0 : Math.abs(this.at-old),
    };
  }
}
