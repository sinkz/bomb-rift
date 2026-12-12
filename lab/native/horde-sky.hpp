#pragma once
#include "horde.hpp"

namespace forge {
void Critter::tide(){
    const Paint foam=enamel(0x33ebdb),water=enamel(0x08aabf),current=lit(0x31ffff);
    loft(water,{},{{.212,.148,.142,0,-.043,.32},{.327,.318,.297,0,0,.54},
        {.611,.407,.364},{.76,.374,.341},{.88,.248,.207,0,-.03,1.27},
        {.968,.09,.068,.051,-.051,1.55}},14,.921);
    // A recessed mask with a scalloped edge and two unbroken lanterns.
    orb(ink,{0,.609,.251},{.319,.244,.184},rx(-.228),12,8,.886);
    face(body,{0,.634,.405},.122,.079,.28,false,.198);
    jewel(gold,{0,.834,.306},{.086,.133,.06},rx(-.607));
    jewel(eyes,{0,.841,.336},{.052,.081,.058},rx(-.607));
    for(double s:sides){
        bone=body;
        sweep(gold,{{{s*.204,.422,.316},.012},{{s*.306,.562,.297},.035},
            {{s*.299,.73,.281},.042},{{s*.183,.839,.237},.019}},7);
        auto fin=joint("Fin"+suffix(s),body,{.286*s,.559,0});
        for(int i=0;i<2;i++)
            sweep(i?current:foam,{{{s*.29,.545+.116*i,-.081*i},.053},
              {{s*.403,.703+.071*i,-.056-.084*i},.104,.089},
              {{s*(.457-.037*i),.841+.116*i,-.086-.106*i},.059,.063},
              {{s*(.49-.038*i),.906+.195*i,-.157-.119*i},.001}},8);
        animate.push_back([fin,s](Frames& p,const Phase& k){
            p[fin].q=rz(s*(.137*k.breath-.745*k.draw+.42*k.snap))*rx(-.182*k.bounce);
        });
    }
    int wave=joint("Crest",body,{0,.816,-.03});
    sweep(foam,{{{.018,.817,-.056},.221,.192},{{.035,.949,-.091},.173,.165},
        {{.117,1.075,-.143},.105,.095},{{.144,1.17,-.216},.047},{{.104,1.25,-.267},.001}},11);
    for(int i=-1;i<=1;i++){
        auto trail=joint("Tail"+std::to_string(i+1),body,{.169*i,.38,-.08});
        sweep(i==0?current:water,{{{.189*i,.411,-.107},.147},{{.249*i,.274,-.104},.129},
            {{.253*i,.203-.052*(i==0),-.144},.112},{{.216*i,.124-.052*(i==0),-.222},.051},
            {{.189*i,.154-.062*(i==0),-.445},.001}},9);
        ball(foam,{.225*i,.155,-.52},.033,7);
        animate.push_back([trail,i](Frames& p,const Phase& k){
            p[trail].q=rx(.319*k.breath+.55*k.bounce+.616*k.draw+.099*i)*rz(.312*k.walk);
        });
    }
    animate.push_back([this,wave](Frames& p,const Phase& k){
        p[body].p.y+=.119+.067*k.breath+.16*k.draw-.076*k.snap+.034*k.bounce;
        p[body].q=rx(.183*k.bounce-.286*k.draw+.268*k.snap)*rz(.118*k.walk+.081*k.breath);
        p[wave].q=rz(-.24*k.walk)*rx(.212*k.breath-.224*k.bounce);
        p[wave].s.y=1+.34*k.draw-.33*k.snap;
    });
}
void Critter::healer(){
    const Paint enamelled=enamel(0xfbe8be),teal=lit(0x31f7c6),azure=enamel(0x15767c);
    loft(azure,{},{{.131,.031},{.235,.142,.13,0,0,.64},{.491,.279,.249},
        {.804,.251,.243},{.929,.133}},10,.84,{},false);
    for(int i=0;i<8;i++){
        double a=i*tau/8;
        place({0,.443,0},ry(a),[&](){
            jewel(i%2?gold:enamelled,{0,-.084,.219},{.109,.221,.058},rx(.419));
        });
    }
    ring(gold,{0,.48,0},.263,.041,rx(pi/2),1,14,5);
    orb(enamelled,{0,.698,0},{.324,.294,.312},{},12,7,.777);
    orb(ink,{0,.696,.22},{.277,.185,.153},rx(-.216),12,7,.69);
    face(body,{0,.714,.343},.102,.065,.267,false,-.16);
    jewel(gold,{0,.91,.236},{.133,.179,.066},rx(-.427));
    jewel(teal,{0,.925,.263},{.075,.118,.057},rx(-.427));
    ring(gold,{0,.705,-.288},.139,.024,{},1,15,5);
    jewel(azure,{0,.702,-.313},{.127,.208,.072},ry(pi));
    jewel(teal,{0,.702,-.363},{.082,.113,.049},ry(pi));
    int halo=joint("Aureole",body,{0,.726,-.133});
    ring(gold,{0,.726,-.133},.516,.038,{},1,22,6);
    ring(teal,{0,.726,-.133},.456,.016,{},1,20,5);
    for(int i=0;i<8;i++){
        double a=i*tau/8;
        V o{sin(a)*.513,.726+cos(a)*.513,-.133};
        jewel(i%2?teal:gold,o,{.094,.158,.093},rz(-a));
        if(i%2==0)jewel(teal,o+Z*.058,{.058,.097,.061},rz(-a));
    }
    for(double s:sides){
        int wing=joint("Wing"+suffix(s),body,{.235*s,.575,.059});
        for(int i=0;i<3;i++){
            V pt{(.398-.029*i)*s,.569-.096*i,.083};
            Q q=rz((-1.107-.357*i)*s);
            jewel(i%2?gold:enamelled,pt,{.078,.232-.039*i,.097},q);
            jewel(azure,pt+Z*.063,{.03,.122-.022*i,.042},q);
        }
        animate.push_back([s,wing](Frames& p,const Phase& k){
            p[wing].q=rz(s*(.164*k.breath+.255*k.walk+.706*k.draw-.415*k.snap));
        });
    }
    animate.push_back([this,halo](Frames& p,const Phase& k){
        p[body].p.y+=.083+.057*k.breath+.025*k.bounce+.126*k.draw;
        p[body].q=rx(.086*k.bounce-.149*k.draw+.213*k.snap)*rz(.101*k.walk);
        p[halo].q=rz(.226*k.breath-.172*k.walk+tau*k.draw+pi*.5*k.snap);
        p[halo].s=one*(1+.147*k.draw+.025*k.breath-.11*k.snap);
    });
}
} // namespace forge
