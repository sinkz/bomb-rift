#pragma once
#include "glb.hpp"

// Spark's details use real joints and one isolated, white cloth material.
// Mounts stay in the file so boots, backpack and charms can follow each pose.
namespace forge {
enum class SparkAct { Idle, Run, Plant, Dash, Block, Hit, Cheer, Fall, Salute };
struct Spark:Brush {
    const Paint cloth=fabric(0xfff9f3), ink=Paint(0x21182d), glove=enamel(0xfff3d9),
        suitShade=fabric(0xcac0d2), hem=fabric(0xffedcc), gold=metal(0xffb337),
        honey=enamel(0xff9121), copper=metal(0xb65620), leather=Paint(0x70362a),
        chestnut=Paint(0x432029), red=enamel(0xf62b1b), fold=Paint(0x9c1326),
        flame=Paint(0xff6331), shine=Paint(0xfffbec), lens=Paint(0xff9948);
    int root,body,head,eyes,brows,antenna,scarf;
    struct Limb { int shoulder,arm,hand,leg,shoe,tail; double side; };
    vector<Limb> limbs;
    Spark(){
        root=joint("Origin",-1,{});
        body=joint("Jacket",root,{0,.35,0});
        head=joint("Helmet",body,{0,1.035,0});
        eyes=joint("Gaze",head,{0,1.008,.48});
        brows=joint("Brows",head,{0,1.102,.48});
        antenna=joint("Antenna",head,{-.113,1.389,-.019});
        scarf=joint("Scarf",body,{-.212,.691,-.266});
        for(double s:{-1.,1.}){
            auto name=suffix(s);
            int upper=joint("Sleeve"+name,body,{s*.322,.572,.003});
            int lower=joint("Cuff"+name,upper,{s*.394,.462,.005});
            int hand=joint("Glove"+name,lower,{s*.417,.364,.049});
            int leg=joint("Leg"+name,root,{s*.143,.325,0});
            int shoe=joint("Boot"+name,leg,{s*.16,.15,.045});
            int tail=joint("Tail"+name,scarf,{-.261,.697,-.311});
            limbs.push_back({upper,lower,hand,leg,shoe,tail,s});
        }
    }
    void makeHead();
    void jacket();
    void gloves();
    void clothEnds();
    void insignia();
    void outfit();
    void pose(vector<Pose>&,SparkAct,double) const;
    void save(const std::filesystem::path& out) const;
};

inline void Spark::makeHead(){
    bone=head;
    // A single domed shell and a stepped brass bezel surrounding a deep visor.
    loft(enamel(0xede4ca),{0,1.055,-.014},{{-.357,.252,.215,0,0,.56},
        {-.323,.336,.29,0,0,.77},{-.256,.407,.357},{-.122,.447,.396},
        {.074,.449,.405},{.183,.417,.377},{.256,.363,.327},
        {.325,.256,.231},{.358,.134,.118},{.364,.057,.054}},28,.727);
    // Seam and brass trim follow the dome behind both headphones.
    for(double s:{-1.,1.}){
        V ear{s*.419,1.014,-.023};
        const Q q=ry(s*pi*.5);
        place(ear,q,[&]{
            barrel(ink,{0,0,-.05},{0,0,.045},.169,.165,20);
            barrel(copper,{0,0,.011},{0,0,.062},.168,.146,20);
            barrel(gold,{0,0,.054},{0,0,.084},.15,.132,20);
            barrel(ink,{0,0,.08},{0,0,.094},.103,.103,18);
            barrel(honey,{0,0,.092},{0,0,.107},.085,.073,18);
            bolt(gold,{0,0,.11},.034);
            for(int j=0;j<4;j++){
                double a=j*pi/2+.785;
                bolt(chestnut,{.119*cos(a),.119*sin(a),.081},.012);
            }
            block(copper,{0,.148,.012},{.045,.042,.023},rz(.08));
            block(gold,{0,.167,.022},{.036,.015,.021});
        });
        sweep(enamel(0xfff6da),{{{s*.449,1.18,-.019},.041,.02},{{s*.423,1.239,-.013},.044,.022},
             {{s*.363,1.321,-.009},.044,.016},{{s*.241,1.394,-.007},.037,.014},
             {{s*.045,1.424,-.01},.022,.008}},9,Z);
        // Rear side plates, vents and buckles are visible while running north.
        orb(enamel(0xd6c7a9),{s*.235,1.023,-.352},{.087,.096,.035},ry(-s*.36),12,6,.51);
        for(int i=-1;i<=1;i++)block(chestnut,{s*.235,1.016+.047*i,-.381},
            {.053,.009,.009},ry(-s*.36),.35,8);
        bolt(copper,{s*.331,.913,-.277},.024,ry(pi-s*.738));
    }
    // Each lip recesses into the next one along Z. A single smooth seal
    // replaces the overlapping domes, especially visible in profile.
    const Q forward=rx(pi*.5);
    const V center{0,1.018,0};
    loft(0xcdbca0,center,{{.151,.371,.244},{.275,.415,.269},{.328,.414,.272},
        {.371,.394,.258}},32,.548,forward);
    loft(enamel(0xffefd5),center,{{.314,.414,.27},{.332,.418,.274},{.379,.407,.266},
        {.411,.383,.245},{.427,.343,.228}},36,.546,forward);
    loft(ink,{0,1.009,0},{{.393,.359,.226},{.428,.366,.229},
        {.463,.339,.21},{.475,.282,.152}},36,.493,forward);
    loft(lens,{0,1.001,0},{{.443,.303,.171},{.464,.318,.183},{.478,.311,.175},
        {.484,.234,.141},{.487,.116,.08}},36,.513,forward);
    sweep(shine,{{{-.305,1.279,.282},.004},{{-.247,1.308,.259},.013,.01},
        {{-.126,1.323,.265},.01,.009},{{-.082,1.327,.264},.002}},7,Y);
    for(double s:{-1.,1.}){
        orb(gold,{s*.367,1.016,.407},{.024,.143,.049},ry(s*.31),12,8,.597);
        for(double k:{-.098,.098})bolt(copper,{s*.369,1.016+k,.453},.011,ry(s*.26));
        bone=eyes;
        orb(ink,{s*.124,.992,.485},{.038,.094,.02},ry(s*.088),16,10,.494);
        orb(Paint(0x54283b),{s*.124,.936,.503},{.029,.018,.005},{},10,6,.68);
        orb(shine,{s*.124-.011,1.039,.505},{.012,.022,.005},{},10,6,.72);
        bone=brows;
        const double x=s*.138;
        plate(ink,{{x-.082*s,1.103,.507},{x+.078*s,1.143,.503},
            {x+.089*s,1.107,.503},{x-.076*s,1.065,.51}},.029,.094);
        bone=head;
        for(int j=0;j<2;j++){
            orb(0xf57036,{s*(.21+.034*j),.958,.484-.004*j},{.008,.019,.004},
                rz(-.45),8,4);
        }
    }
    // Rear serial plate, top swivel and the offset bouncing antenna.
    block(copper,{0,.959,-.411},{.103,.058,.014},rx(.139));
    block(ink,{0,.959,-.424},{.083,.043,.009},rx(.139));
    for(int j=-1;j<=1;j++)block(gold,{.036*j,.959,-.435},{.008,.028-.007*abs(j),.005},rz(.276));
    bone=antenna;
    const V swivel=rig.joints[antenna].pivot;
    place(swivel,{},[&]{
        barrel(copper,-Y*.023,Y*.052,.079,.068,16);
        barrel(gold,Y*.038,Y*.075,.064,.057,16);
        barrel(ink,Y*.061,Y*.205,.037,.031);
        for(int j=0;j<3;j++)
            barrel(j==2?gold:copper,Y*(.085+j*.039),Y*(.102+j*.039),.038);
        ball(honey,Y*.218,.093,20);
        ring(gold,Y*.22,.091,.007,rx(pi*.5),1,20,6);
        orb(shine,{-.031,.267,.065},{.019,.023,.011},ry(-.35)*rx(-.38));
    });
}
}
