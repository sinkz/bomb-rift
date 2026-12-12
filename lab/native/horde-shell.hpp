#pragma once
#include "horde.hpp"

namespace forge {
void Critter::crawler(bool web){
    const Paint carapace=enamel(web?0x542567:0x243675),tip{web?0xef8abbU:0xffb84cU};
    const Paint mantle=enamel(web?0x903591:0x3852c3);
    int head=joint("Jaw",body,{0,.411,.176});
    orb(carapace,{0,.409,.283},{.331,.26,.264},rx(-.17),12,7,.831);
    face(head,{0,.468,.514},.128,.081,.31,!web,.2);
    if(web){
        for(double s:sides){
            bead(ink,{s*.076,.598,.454},{.067,.067,.057});
            bead(eyes,{s*.076,.612,.477},{.046,.053,.046});
            bead(eyes,{s*.251,.554,.396},{.04,.052,.04});
            bead(mantle,{.125*s,.339,.504},{.091,.081,.097});
            sweep(tip,{{{s*.124,.321,.546},.058},{{s*.106,.226,.614},.04},
                {{s*.061,.179,.607},.004}},7,X,false);
        }
    }else{
        for(double s:sides){
            sweep(gold,{{{s*.157,.284,.444},.077},{{s*.175,.286,.587},.06},
                {{s*.116,.325,.687},.025},{{s*.07,.378,.703},.002}},7,X,false);
        }
        sweep(gold,{{{0,.556,.422},.094},{{0,.716,.472},.081},{{0,.843,.448},.055}},8,X,false);
        for(double s:sides)
            sweep(gold,{{{0,.789,.461},.06},{{s*.091,.893,.405},.068},
                {{s*.178,.948,.366},.049},{{s*.188,1.027,.34},.002}},8,X,false);
        jewel(lit(0xb27bf5),{0,.72,.557},{.049,.075,.038},rx(-.19));
    }
    const int shell=joint("Shell",body,{0,.425,-.14});
    orb(carapace,{0,.397,-.151},{.404,.338,.446},{},12,7,.843);
    for(double s:sides){
        orb(mantle,{s*.196,.527,-.159},{.21,.244,.411},rz(-.28*s),12,6,.799);
        sweep(web?lit(0xd95cff):gold,{{{s*.383,.47,.047},.026},
            {{s*.399,.47,-.162},.031},{{s*.359,.47,-.416},.024},
            {{s*.243,.432,-.534},.011}},6);
        for(int i=0;i<3;i++){
            double z=-.355+.185*i;
            jewel(web?tip:gold,{.279*s,.726+.038*(i==1),z},{.049,.081,.036},
                rz(-.61*s)*rx(-pi/2+.398*(i-1)));
        }
    }
    if(web){
        // The spinneret opens like a three-pronged amethyst crown.
        for(int i=-1;i<=1;i++){
            int shard=joint("Prism"+std::to_string(i+1),shell,{.111*i,.668,-.218});
            auto split=rz(-.615*i)*rx(-.256);
            jewel(lit(0xba3fec),{.176*i,.779,-.245},{.128,i==0?.325:.236,.168},split);
            jewel(enamel(0xf887f4),{.176*i,.811,-.111},{.051,.143,.061},split);
            animate.push_back([shard,i](Frames& p,const Phase& k){
                p[shard].q=rz(-.288*i*k.draw);
                p[shard].s.y=1+.475*k.draw-.257*k.snap+.094*k.breath;
            });
        }
    }else{
        sweep(gold,{{{0,.437,-.569},.038},{{0,.662,-.464},.038},{{0,.744,-.244},.044},
            {{0,.74,-.002},.041},{{0,.643,.173},.037}},8);
        for(double s:sides){
            const int wing=joint("Plate"+suffix(s),shell,{s*.212,.449,-.112});
            plate(gold,{{s*.399,.543,-.276},{s*.428,.625,-.135},{s*.427,.538,.042},
                {s*.416,.335,-.024},{s*.384,.311,-.221}},.044,.23,X*s);
            jewel(carapace,{s*.44,.477,-.119},{.074,.111,.041},ry(s*pi/2));
            animate.push_back([s,wing](Frames& p,const Phase& k){
                p[wing].p.x+=s*(.092*k.draw+.021*k.breath);
                p[wing].q=rz(s*(.19*k.draw-.22*k.snap));
            });
        }
    }
    // Tripod gait. Pair diagonals so at least three tips retain contact.
    int count=web?4:3;
    for(double s:sides)for(int i=0;i<count;i++){
        double v=i*2./(count-1)-1;
        V root{s*.225,.31,-.058+.245*v},knee{s*(.587-.074*v*v),.442,-.062+.363*v};
        V toe{s*(.642-.093*v*v),.013,-.037+.485*v};
        auto leg=joint("Leg"+suffix(s)+std::to_string(i+1),body,root);
        rod(carapace,root,knee,.072,.048,7);
        ball(web?mantle:gold,knee,.072,7);
        sweep(ink,{{knee,.054},{lerp(knee,toe,.326)+V{s*.033,0,0},.056},
            {lerp(knee,toe,.86),.041},{toe,.011}},7,X,false);
        rod(web?tip:mantle,lerp(knee,toe,.648)+V{.018*s,0,0},lerp(knee,toe,.9),.05,.034,7,false);
        double foot=i%2?s:-s;
        animate.push_back([leg,foot,v,s](Frames& p,const Phase& k){
            p[leg].p.y+=max(0.,foot*k.walk)*.126+v*v*.029*k.draw;
            p[leg].p.z+=foot*k.walk*.086;
            p[leg].q=ry(.213*s*k.walk*foot)*rz(.1*s*k.draw);
        });
    }
    animate.push_back([this,head,shell,web](Frames& p,const Phase& k){
        p[body].q=rz(.051*k.walk);
        p[body].p.y+=.028*k.bounce+(web?.067:.115)*k.snap;
        p[head].q=rx(-.128*k.draw-.058*k.breath+(web?.26:-.54)*k.snap);
        p[head].p.z+=.081*k.snap;
        p[shell].q=rx((web?.423:.2)*k.draw-.173*k.snap);
        p[shell].p.y+=.028*k.breath+.071*k.draw;
    });
}
} // namespace forge
