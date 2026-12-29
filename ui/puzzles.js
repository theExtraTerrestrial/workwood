/* ---------- the constellation game: its puzzles, and what you have found (design/round139.html, round140.html) ----------
   A puzzle is drawn in one stroke: each line once, any star as often as it takes. So only those of the sky's constellations
   are here that can be drawn so: at most two of their stars have an odd number of lines. The invented ones are everyday
   things, large and turned (t, in degrees); they stand upright once they are found.
   k a name of its own, n what it is called, q the riddle, f what is told of it, p its stars, e its lines (two stars each, in
   base 36), x and y its place on the star chart, from the middle, as parts of the wheel.

   The star positions of the real ones are from d3-celestial (https://github.com/ofrohn/d3-celestial):

   Copyright (c) 2015, Olaf Frohn
   All rights reserved.

   Redistribution and use in source and binary forms, with or without modification, are permitted provided that the
   following conditions are met:

   1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following
   disclaimer.

   2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following
   disclaimer in the documentation and/or other materials provided with the distribution.

   3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote
   products derived from this software without specific prior written permission.

   THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES,
   INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
   DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
   SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES;
   LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
   CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
   SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE. */
window.Stars=(()=>{
const REAL=[
  {k:"plough",n:"The Plough",q:"Seven stars that could hold water",f:"Follow the two stars at the front of the bowl and they lead you to the North Star.",p:[[-0.91,0.42],[-0.53,0.09],[-0.21,0.07],[0.17,0.02],[0.41,0.24],[0.91,-0.05],[0.78,-0.42]],e:"01 12 23 34 45 56 63",x:-0.44,y:0.44},
  {k:"cassiopeia",n:"Cassiopeia",q:"A letter nobody posted",f:"A queen who boasted. Seen from northern Europe she never sets, and circles the North Star all night.",p:[[0.85,0.09],[0.34,0.52],[0.02,-0.04],[-0.47,0.01],[-0.85,-0.52]],e:"01 12 23 34",x:0.07,y:-0.15},
  {k:"orion",n:"Orion",q:"Three in a row, and someone wears them",f:"The hunter. Put Betelgeuse, his shoulder, where the Sun is and it would reach past the path of Mars.",p:[[-0.51,-0.86],[0.25,-0.75],[-0.15,0.08],[-0.03,0.01],[0.07,-0.08],[-0.32,0.86],[0.51,0.71]],e:"01 02 14 23 34 25 46 56",x:0.54,y:-0.18},
  {k:"cepheus",n:"Cepheus",q:"A house, as a child draws it",f:"A king in the Greek tales. One of his stars, Delta Cephei, gave its name to the stars that measure how far away other galaxies are.",p:[[0.48,0.43],[0.25,-0.23],[-0.48,-0.88],[-0.38,0.17],[-0.03,0.88]],e:"01 12 23 34 40 13",x:-0.07,y:0.22},
  {k:"lyr",n:"The Lyre",q:"A little box of strings beneath a bright lamp",f:"Vega, its bright star, was the North Star some fourteen thousand years ago, and will be again.",p:[[0.18,-0.35],[0.18,-0.84],[0.54,-0.65],[-0.3,-0.18],[-0.54,0.84],[-0.08,0.68]],e:"01 02 03 05 12 34 45",x:-0.41,y:-0.03},
  {k:"leo",n:"The Lion",q:"A question mark, the wrong way round",f:"The hook of stars is his mane. Regulus, at the foot of it, spins so fast that it bulges at the middle.",p:[[0.64,0.45],[0.65,0.15],[0.45,-0.04],[-0.36,-0.1],[-0.95,0.24],[-0.38,0.22],[0.5,-0.27],[0.84,-0.45],[0.95,-0.32]],e:"01 12 26 67 78 23 34 45 50",x:-0.09,y:0.51},
  {k:"delphinus",n:"The Dolphin",q:"A small one, leaping",f:"Two of its stars, Sualocin and Rotanev, are an astronomer’s name spelled backwards: Nicolaus Venator.",p:[[0.56,0.83],[0.19,-0.3],[0.02,-0.75],[-0.56,-0.83],[-0.3,-0.47]],e:"01 12 23 34 41",x:-0.45,y:-0.31},
  {k:"umi",n:"The Little Bear",q:"Hold its tail to find north",f:"The star at the tip of its tail is the North Star.",p:[[-0.08,0.38],[-0.3,0.58],[0.12,0.99],[0.31,0.71],[-0.31,-0.1],[-0.25,-0.6],[-0.11,-0.99]],e:"01 03 04 12 23 45 56",x:-0.32,y:0.21},
  {k:"aur",n:"The Charioteer",q:"A crooked ring, and a goat along for the ride",f:"Capella, his brightest star, is really four: two yellow giants close together, and two small red stars far out.",p:[[-0.41,-0.26],[0.14,-0.32],[0.29,0.02],[0.46,0.59],[0.02,0.94],[-0.46,0.29],[-0.33,-0.94],[0.34,-0.17]],e:"01 05 06 12 16 17 23 27 34 45",x:0.41,y:0.16},
  {k:"corona",n:"The Northern Crown",q:"Half a ring",f:"The crown of Ariadne. One of its stars flares up about once in eighty years.",p:[[0.65,-0.69],[0.95,-0.11],[0.57,0.52],[0.11,0.63],[-0.3,0.69],[-0.76,0.47],[-0.95,-0.31]],e:"01 12 23 34 45 56",x:-0.57,y:0.18},
  {k:"gemini",n:"The Twins",q:"Two, never apart",f:"Castor looks like one star. It is six.",p:[[-0.65,-0.76],[-0.91,-0.4],[0.42,-0.09],[0.91,0.14],[-0.38,0.22],[-0.02,0.36],[0.6,0.76],[-0.17,-0.58]],e:"07 72 23 14 45 56 01",x:0.8,y:0.07},
  {k:"tri",n:"The Triangle",q:"Exactly what it looks like",f:"A whole spiral galaxy lies in it, almost three million light years away.",p:[[0.69,0.72],[-0.26,-0.72],[-0.69,-0.43]],e:"01 02 12",x:0.31,y:-0.08},
  {k:"ari",n:"The Ram",q:"A short, bent horn",f:"The ram with the golden fleece. The zodiac still begins with his name.",p:[[-0.84,-0.54],[0.41,0],[0.8,0.35],[0.84,0.54]],e:"01 12 23",x:0.35,y:-0.35},
  {k:"cap",n:"The Sea Goat",q:"Half of it swims",f:"Half goat, half fish. It was drawn that way in Babylon already.",p:[[0.84,-0.54],[0.76,-0.38],[0.61,-0.14],[0.28,0.42],[0.18,0.54],[-0.44,0.21],[-0.84,-0.26],[-0.38,-0.23],[-0.08,-0.2]],e:"01 08 12 23 34 45 56 67 78",x:-0.51,y:-0.63},
  {k:"ser",n:"The Serpent",q:"Held, not caught",f:"The only constellation in two pieces, one on each side of the Serpent Bearer.",p:[[0.79,0.61],[0.4,0.58],[0.08,0.23],[-0.25,-0.18],[-0.79,-0.61]],e:"01 12 23 34",x:-0.7,y:0.41},
  {k:"crv",n:"The Crow",q:"Four corners and a stolen drink",f:"Apollo sent the crow for water. It came back late, with an excuse.",p:[[0.58,0.81],[0.52,0.4],[0.26,-0.61],[-0.41,-0.81],[-0.58,0.55]],e:"01 12 14 23 34",x:-0.06,y:0.81},
  {k:"psc",n:"The Fishes",q:"Two on one line",f:"On the first day of spring the Sun stands in front of these stars.",p:[[-0.32,-0.35],[-0.29,-0.58],[-0.51,0.02],[-0.66,0.27],[-0.85,0.53],[-0.63,0.42],[-0.34,0.35],[-0.09,0.35],[0.41,0.38],[0.61,0.42],[0.85,0.51],[0.59,0.58]],e:"01 02 23 34 45 56 67 78 89 9a 9b ab",x:-0.09,y:-0.58},
  {k:"cra",n:"The Southern Crown",q:"The other half ring",f:"One of the 48 constellations Ptolemy listed almost two thousand years ago.",p:[[-0.29,-0.75],[-0.66,-0.75],[-0.79,-0.55],[-0.81,-0.21],[-0.73,0.06],[-0.49,0.43],[0.1,0.75],[0.81,0.53]],e:"01 12 23 34 45 56 67",x:-0.67,y:-0.15},
  {k:"cet",n:"The Sea Monster",q:"Something large turns over in the deep",f:"Mira, one of its stars, fades from sight and comes back about every eleven months.",p:[[-0.66,-0.31],[-0.5,-0.53],[-0.67,-0.61],[-0.83,-0.56],[-0.86,-0.35],[-0.4,-0.05],[-0.11,0.26],[-0.04,0.5],[0.57,0.61],[0.86,0.21],[0.33,0.26],[0.17,0.17]],e:"01 04 05 12 23 34 56 67 6b 78 89 9a ab",x:0.09,y:-0.4},
  {k:"lyn",n:"The Lynx",q:"You need its eyes to see it",f:"Hevelius chose the name because you need the eyes of a lynx to see it.",p:[[0.72,-0.69],[0.49,-0.57],[0.38,-0.05],[-0.09,0.29],[-0.46,0.34],[-0.68,0.57],[-0.72,0.69]],e:"01 12 23 34 45 56",x:0.16,y:0.12},
  {k:"hya",n:"The Sea Serpent",q:"The longest of them all",f:"The largest of all 88 constellations.",p:[[0.87,-0.48],[0.73,-0.4],[0.66,-0.19],[0.54,-0.07],[0.38,-0.04],[0.09,0.29],[-0.44,0.2],[-0.65,0.35],[-0.87,0.48]],e:"01 12 23 34 45 56 67 78",x:0.51,y:0.39},
  {k:"lmi",n:"The Little Lion",q:"The cub nobody mentions",f:"Hevelius added it in 1687, between the Lion and the Great Bear.",p:[[0.17,0.01],[-0.29,0.19],[-0.98,0.1],[-0.33,-0.17],[0.98,-0.19]],e:"01 03 04 12 23",x:0.13,y:0.37},
  {k:"lac",n:"The Lizard",q:"A small zigzag between bigger names",f:"Johannes Hevelius put it here in 1687, in a gap between the Swan and Andromeda.",p:[[0.07,-0.96],[-0.1,-0.7],[-0.06,-0.36],[0.13,-0.2],[-0.09,0.25],[-0.33,0.09],[0.05,-0.6],[0.33,0.7],[0.28,0.96]],e:"01 06 12 23 25 26 34 45 47 78",x:-0.18,y:-0.31},
  {k:"vul",n:"The Little Fox",q:"It had a goose once",f:"The first pulsar ever found was found here, in 1967.",p:[[0.91,0.43],[0.5,0.01],[-0.25,0.09],[-0.47,-0.4],[-0.91,-0.43]],e:"01 12 23 34",x:-0.16,y:-0.05},
  {k:"tuc",n:"The Toucan",q:"Mostly beak",f:"The Small Magellanic Cloud, another small galaxy next to ours, lies in it.",p:[[0.97,-0.08],[0.09,-0.47],[-0.97,0.22],[-0.77,0.43],[-0.5,0.47],[0.7,0.46]],e:"01 05 12 23 34 45",x:0.01,y:-0.81},
  {k:"pav",n:"The Peacock",q:"All tail",f:"One of twelve southern constellations that come from Dutch voyages in the 1590s.",p:[[-0.63,-0.67],[-0.6,0.17],[-0.3,0.1],[0.41,-0.25],[0.71,-0.25],[0.8,-0.03],[0.97,0.14],[0.36,0.55],[-0.15,0.67],[-0.97,0.25]],e:"01 12 18 19 23 34 45 56 67 78",x:-0.7,y:-0.42},
  {k:"phe",n:"The Phoenix",q:"It will be back",f:"The largest of the twelve that come from Dutch voyages in the 1590s.",p:[[0.5,-0.72],[-0.33,-0.25],[-0.8,-0.61],[-0.79,0.05],[-0.33,0.72],[0.8,-0.29]],e:"01 05 12 14 15 23 34",x:0.26,y:-0.76},
  {k:"vol",n:"The Flying Fish",q:"It leaves the water for a moment",f:"Sailors in the south saw such fish leap beside their ships.",p:[[-0.91,-0.26],[-0.28,-0.42],[0.05,0],[0.87,-0.05],[0.91,0.42]],e:"01 02 12 23 24 34",x:0.75,y:0.32},
  {k:"dor",n:"The Goldfish",q:"Small, bright, and far from any bowl",f:"Most of the Large Magellanic Cloud, a small galaxy next to ours, lies in it.",p:[[0.69,-0.72],[0.36,-0.4],[-0.46,0.37],[-0.54,0.72],[-0.69,0.47],[-0.12,-0.17]],e:"01 12 15 23 24 25 34",x:0.79,y:-0.21},
  {k:"ind",n:"The Indian",q:"A few faint stars, late to be named",f:"One of its stars, Epsilon Indi, is among the nearest to the Sun: not quite twelve light years away.",p:[[0.74,-0.67],[0.56,-0.12],[0.33,0.67],[-0.74,0.33],[-0.1,0.06]],e:"01 04 12 23 34",x:-0.27,y:-0.77},
  {k:"ara",n:"The Altar",q:"Smoke rises here, far to the south",f:"The altar where the gods of Olympus swore to stand together.",p:[[-0.27,0.18],[-0.36,0.88],[0.48,0.62],[0.33,0.11],[0.33,-0.34],[-0.48,-0.88]],e:"01 05 12 23 34 45",x:-0.81,y:0.08},
  {k:"vel",n:"The Sails",q:"A ship was broken up, this part caught the wind",f:"Once part of the great ship Argo, which astronomers cut into sails, keel and stern.",p:[[0.45,0.55],[0.04,0.53],[-0.33,0.51],[-0.97,0.24],[-0.67,-0.39],[-0.06,-0.55],[0.25,-0.32],[0.97,0.1]],e:"01 12 23 34 45 56 67",x:0.51,y:0.64},
  {k:"mus",n:"The Fly",q:"It buzzes below the cross",f:"An atlas of 1603 took it for a bee, and the mistake lasted two centuries.",p:[[0.81,-0.59],[0.06,-0.38],[-0.36,-0.11],[-0.57,-0.34],[-0.81,0.49],[-0.25,0.59]],e:"01 12 23 25 34 45",x:-0.36,y:0.73}];
/* on the chart once all the real ones are found; never a puzzle */
const SECRET=[
  {k:"koi",n:"The Koi",p:[[-0.92,0],[-0.37,-0.39],[0.23,-0.26],[0.51,0],[0.23,0.26],[-0.37,0.39],[0.92,-0.39],[0.92,0.39]],e:"01 12 23 34 45 50 36 67 73",x:0.24,y:0.78},
  {k:"cat",n:"The Cat",p:[[-0.64,-0.76],[-0.24,-0.36],[0.24,-0.36],[0.64,-0.76],[0.68,0.28],[0,0.76],[-0.68,0.28]],e:"01 12 23 34 45 56 60",x:0.67,y:-0.45},
  {k:"cup",n:"The Full Cup",p:[[-0.84,-0.54],[0.33,-0.54],[0.19,0.54],[-0.66,0.54],[0.84,-0.3],[0.7,0.21]],e:"01 12 23 30 14 45 52",x:0.49,y:-0.65}];
const INV=[
  {k:"key",n:"The Key",q:"It is only at home in one place",p:[[-1,0],[-0.66,-0.36],[-0.3,0],[-0.66,0.36],[0.5,0],[0.5,0.42],[0.92,0.42],[0.92,0]],e:"01 12 23 30 24 45 56 67 47",t:128},
  {k:"umbrella",n:"The Umbrella",q:"It opens when the sky does",p:[[0,-0.96],[0.69,-0.69],[0.96,-0.08],[0,-0.04],[-0.96,-0.08],[-0.69,-0.69],[0,0.73],[-0.27,0.96],[-0.5,0.69]],e:"01 12 23 34 45 50 03 36 67 78",t:-140},
  {k:"rocket",n:"The Rocket",q:"Everything it leaves behind gets smaller",p:[[0,-1],[0.3,-0.5],[0.3,0.4],[-0.3,0.4],[-0.3,-0.5],[0.68,0.75],[-0.68,0.75],[0,0.95]],e:"01 12 23 34 40 14 15 52 46 63 27 73",t:-104},
  {k:"sailboat",n:"The Sailing Boat",q:"It gets nowhere on a calm day",p:[[0,0.39],[0.88,0.39],[0.53,0.85],[-0.53,0.85],[-0.88,0.39],[0,0.07],[0.71,0.07],[0,-0.85],[-0.67,0.07]],e:"01 12 23 34 40 05 56 67 78 85 57",t:-68},
  {k:"teapot",n:"The Teapot",q:"It sings before it serves",p:[[-0.45,-0.3],[0.45,-0.3],[0.6,0.3],[0.35,0.7],[-0.35,0.7],[-0.6,0.3],[0,-0.68],[1.05,-0.4],[-1.02,-0.25],[-1,0.22]],e:"01 12 23 34 45 50 06 61 17 72 08 89 95",t:-140},
  {k:"mug",n:"The Mug",q:"Mornings begin in it",p:[[0.25,-0.32],[0.25,-0.65],[-0.76,-0.65],[-0.76,0.65],[0.25,0.65],[0.25,0.32],[0.76,-0.29],[0.76,0.25]],e:"01 12 23 34 45 50 06 67 75",t:108},
  {k:"lighthouse",n:"The Lighthouse",q:"It stays put so that others can travel",p:[[-0.32,1],[0.32,1],[0.2,-0.3],[-0.2,-0.3],[0.2,-0.65],[-0.2,-0.65],[0,-1],[1,-0.95],[1,-0.1]],e:"01 12 23 30 24 45 53 56 64 47 78 82",t:152},
  {k:"hourglass",n:"The Hourglass",q:"Turn it over and it starts again",p:[[-0.37,-0.44],[-0.62,-0.78],[0.62,-0.78],[0.37,-0.44],[0,0],[0.62,0.78],[-0.62,0.78]],e:"01 12 23 34 45 56 64 40 03",t:-96},
  {k:"bicycle",n:"The Bicycle",q:"It falls over when it stops",p:[[-1,0.4],[-0.62,0.02],[-0.24,0.4],[-0.62,0.78],[0.24,0.4],[0.62,0.02],[1,0.4],[0.62,0.78],[-0.24,-0.45],[0.42,-0.45],[0.78,-0.78]],e:"01 12 23 30 45 56 67 74 28 89 95 29 9a",t:76},
  {k:"glasses",n:"The Glasses",q:"You look for them with them on",p:[[-0.2,-0.06],[-0.6,-0.38],[-1,-0.06],[-0.6,0.38],[0.2,-0.06],[0.6,-0.38],[1,-0.06],[0.6,0.38]],e:"01 12 23 30 04 45 56 67 74",t:152},
  {k:"letter",n:"The Letter",q:"It says nothing until you open it",p:[[-0.71,0.71],[-0.71,-0.14],[0,-0.71],[0.71,-0.14],[0,0.28],[0.71,0.71]],e:"01 12 23 31 14 43 35 54 40 05",t:-104},
  {k:"hat",n:"The Top Hat",q:"Magicians reach into it",p:[[-0.41,0.15],[-0.48,-0.83],[0.48,-0.83],[0.41,0.15],[-0.41,0.53],[-0.85,0.53],[-0.51,0.83],[0.51,0.83],[0.85,0.53],[0.41,0.53]],e:"01 12 23 30 04 45 56 67 78 89 93",t:108},
  {k:"camera",n:"The Camera",q:"It blinks once and remembers",p:[[-0.3,-0.37],[-0.74,-0.37],[-0.74,0.67],[0.74,0.67],[0.74,-0.37],[0.3,-0.37],[0,-0.67],[0,-0.16],[0.3,0.16],[0,0.49],[-0.3,0.16]],e:"01 12 23 34 45 56 60 07 78 89 9a a7 75",t:142},
  {k:"rabbit",n:"The Rabbit",q:"It hears you long before you see it",p:[[-0.47,-0.03],[-0.64,-0.77],[-0.27,-0.87],[0,-0.1],[0.27,-0.87],[0.64,-0.77],[0.47,-0.03],[0.57,0.47],[0,0.87],[-0.57,0.47]],e:"01 12 23 34 45 56 67 78 89 90 03 36",t:152},
  {k:"kite",n:"The Kite",q:"It wants to leave, and you hold on",p:[[0,-0.99],[-0.5,-0.49],[0,0.28],[0.5,-0.49],[0,-0.46],[-0.24,0.52],[0.09,0.75],[-0.15,0.99]],e:"01 12 23 30 04 42 25 56 67",t:-80},
  {k:"bottle",n:"The Bottle",q:"The sea has been known to deliver one",p:[[-0.48,0.3],[-0.48,-0.11],[-0.22,-0.4],[-0.22,-0.88],[0.22,-0.88],[0.22,-0.4],[0.48,-0.11],[0.48,0.3],[0.48,0.88],[-0.48,0.88]],e:"01 12 23 34 45 56 67 78 89 90 07",t:-96},
  {k:"mushroom",n:"The Mushroom",q:"It comes up overnight, with its hat on",p:[[0.27,-0.1],[0.96,-0.1],[0.5,-0.87],[-0.5,-0.87],[-0.96,-0.1],[-0.27,-0.1],[0.38,0.87],[-0.38,0.87]],e:"01 12 23 34 45 50 06 67 75",t:-68},
  {k:"padlock",n:"The Padlock",q:"Lose one small thing and it will not talk to you",p:[[-0.34,-0.07],[-0.62,-0.07],[-0.62,0.78],[0.62,0.78],[0.62,-0.07],[0.34,-0.07],[0.34,-0.55],[0,-0.78],[-0.34,-0.55]],e:"01 12 23 34 45 56 67 78 80 05",t:-122},
  {k:"balloon",n:"The Balloon",q:"It rises on nothing but warm air",p:[[-0.29,0.5],[-0.81,-0.09],[-0.66,-0.68],[0,-0.98],[0.66,-0.68],[0.81,-0.09],[0.29,0.5],[-0.22,0.98],[0.22,0.98]],e:"01 12 23 34 45 56 60 07 78 86",t:134},
  {k:"butterfly",n:"The Butterfly",q:"It used to walk",p:[[0,0.04],[0.53,-0.85],[0.92,-0.28],[0.67,0.35],[0.35,0.85],[-0.35,0.85],[-0.67,0.35],[-0.92,-0.28],[-0.53,-0.85]],e:"01 12 20 03 34 40 05 56 60 07 78 80",t:-104},
  {k:"rook",n:"The Rook",q:"A tower that only ever goes straight",p:[[-0.62,0.78],[0.62,0.78],[0.37,0.41],[0.31,-0.19],[0.59,-0.37],[0.59,-0.78],[0.25,-0.78],[0,-0.53],[-0.25,-0.78],[-0.59,-0.78],[-0.59,-0.37],[-0.31,-0.19],[-0.37,0.41]],e:"01 12 23 34 45 56 67 78 89 9a ab bc c0",t:118},
  {k:"fir",n:"The Fir Tree",q:"In December it moves indoors",p:[[0,-0.98],[0.51,-0.31],[0.24,-0.31],[0.86,0.47],[0.2,0.47],[0.2,0.98],[-0.2,0.98],[-0.2,0.47],[-0.86,0.47],[-0.24,-0.31],[-0.51,-0.31]],e:"01 12 23 34 45 56 67 78 89 9a a0",t:164},
  {k:"telescope",n:"The Telescope",q:"It brings the far side of the night to you",p:[[-0.53,-0.14],[0.64,-0.77],[0.78,-0.46],[0.16,-0.16],[-0.21,0.77],[0.53,0.77],[-0.41,0.11],[-0.78,0.2]],e:"01 12 23 34 45 53 36 60 07 76",t:84},
  {k:"shirt",n:"The Shirt",q:"Two arms, one neck, and nobody in it",p:[[-0.27,-0.83],[0,-0.6],[0.27,-0.83],[0.9,-0.43],[0.67,0],[0.4,-0.13],[0.4,0.83],[-0.4,0.83],[-0.4,-0.13],[-0.67,0],[-0.9,-0.43]],e:"01 12 23 34 45 56 67 78 89 9a a0",t:142},
  {k:"bell",n:"The Bell",q:"It speaks only when it is struck",p:[[-0.19,0.49],[-0.87,0.49],[-0.53,0.11],[-0.42,-0.53],[0,-0.95],[0.42,-0.53],[0.53,0.11],[0.87,0.49],[0.19,0.49],[0,0.95]],e:"01 12 23 34 45 56 67 78 80 09 98",t:128},
  {k:"plane",n:"The Paper Plane",q:"It was a page a minute ago",p:[[0.71,-0.71],[-0.71,-0.14],[-0.2,0.14],[-0.14,0.71],[0.11,0.31],[0.48,0.71]],e:"01 12 23 34 45 50 02 24 40",t:76},
  {k:"boot",n:"The Boot",q:"It has a tongue and no mouth",p:[[0,-0.43],[0,-0.77],[-0.63,-0.77],[-0.63,-0.43],[0,0.11],[0.63,0.4],[0.63,0.77],[-0.63,0.77]],e:"01 12 23 30 04 45 56 67 73",t:-68},
  {k:"hammer",n:"The Hammer",q:"It hits the same one on the head all day",p:[[0.18,-0.27],[0.73,-0.38],[0.23,-0.69],[-0.73,-0.69],[-0.73,-0.27],[-0.15,-0.27],[0.18,0.69],[-0.15,0.69]],e:"01 12 23 34 45 50 06 67 75",t:-152},
  {k:"book",n:"The Book",q:"It has a back and no front, and leaves in every season",p:[[0,-0.48],[-0.38,-0.7],[-0.8,-0.54],[-0.8,0.61],[-0.38,0.48],[0,0.7],[0.38,0.48],[0.8,0.61],[0.8,-0.54],[0.38,-0.7]],e:"01 12 23 34 45 56 67 78 89 90 05",t:-164},
  {k:"candle",n:"The Candle",q:"The longer it stands, the shorter it gets",p:[[-0.26,0.56],[-0.83,0.56],[0,0.99],[0.83,0.56],[0.26,0.56],[0.26,-0.17],[0,-0.17],[0.23,-0.6],[0,-0.99],[-0.23,-0.6],[-0.26,-0.17]],e:"01 12 23 34 45 56 67 78 89 96 6a a0 04",t:84},
  {k:"lamp",n:"The Desk Lamp",q:"It bows its head and stays up late",p:[[-0.29,0.49],[-0.66,0.75],[0.07,0.75],[-0.66,0.1],[-0.13,-0.49],[0.22,-0.75],[0.66,-0.25],[0.04,0.01]],e:"01 12 20 03 34 45 56 67 74",t:-104},
  {k:"cactus",n:"The Cactus",q:"It drinks once a year and hugs nobody",p:[[-0.18,0.9],[-0.18,0.4],[-0.72,0.29],[-0.76,-0.33],[-0.18,-0.04],[0,-0.9],[0.22,-0.36],[0.76,-0.65],[0.72,0],[0.22,0.18],[0.22,0.9]],e:"01 12 23 34 45 56 67 78 89 9a a0",t:-140},
  {k:"clock",n:"The Clock",q:"It has a face and two hands, and never waves",p:[[0,-1],[0,0],[1,0],[0.71,-0.71],[-0.71,-0.71],[-1,0],[-0.71,0.71],[0,1],[0.71,0.71]],e:"01 12 23 30 04 45 56 67 78 82",t:164},
  {k:"anchor",n:"The Anchor",q:"Dropped on purpose, so that nothing moves",p:[[0,-0.43],[-0.27,-0.71],[0,-0.98],[0.27,-0.71],[0,0.98],[0.98,0.2],[0.47,0.27],[-0.98,0.2],[-0.47,0.27]],e:"01 12 23 30 04 45 56 64 47 78 84",t:76},
  {k:"snowman",n:"The Snowman",q:"A warm welcome is the end of him",p:[[0,-0.14],[0.38,-0.49],[0,-0.91],[-0.38,-0.49],[0.59,0.21],[0.42,0.91],[-0.42,0.91],[-0.59,0.21]],e:"01 12 23 30 04 45 56 67 70",t:84},
  {k:"cone",n:"The Ice Cream",q:"Be quick, or it is on your hand",p:[[-0.27,0.35],[0,1],[0.27,0.35],[0.48,-0.13],[0.58,-0.61],[0,-1],[-0.58,-0.61],[-0.48,-0.13]],e:"01 12 23 34 45 56 67 70 03 37 72",t:108},
  {k:"apple",n:"The Apple",q:"One of these is said to have explained gravity",p:[[0,-0.29],[0.42,-0.48],[0.77,-0.06],[0.61,0.54],[0.19,0.89],[-0.19,0.89],[-0.61,0.54],[-0.77,-0.06],[-0.42,-0.48],[0,-0.77],[0.45,-0.89]],e:"01 12 23 34 45 56 67 78 80 09 9a a0",t:128},
  {k:"scissors",n:"The Scissors",q:"Two that meet and part whatever comes between them",p:[[-0.51,-0.86],[0,0],[0.21,0.51],[0.51,0.86],[0.72,0.45],[-0.72,0.45],[-0.51,0.86],[-0.21,0.51],[0.51,-0.86]],e:"01 12 23 34 41 15 56 67 71 18",t:-164},
  {k:"duck",n:"The Rubber Duck",q:"It never sinks, and lives by the bath",p:[[-0.96,-0.27],[-0.6,-0.45],[-0.27,-0.78],[0.02,-0.45],[-0.09,-0.02],[0.49,0.05],[0.96,-0.27],[0.71,0.71],[-0.42,0.78],[-0.82,0.31],[-0.53,-0.05]],e:"01 12 23 34 45 56 67 78 89 9a a0",t:-96},
  {k:"carrot",n:"The Carrot",q:"The best of it grows where nobody sees",p:[[0,-0.37],[-0.46,-0.73],[-0.2,-0.98],[0.2,-0.98],[0.46,-0.73],[0.4,-0.21],[0,0.98],[-0.4,-0.21]],e:"01 12 20 03 34 40 05 56 67 70",t:-152},
  {k:"gem",n:"The Diamond",q:"Nothing scratches it but its own kind",p:[[-0.96,-0.29],[-0.5,-0.86],[0,-0.86],[0.5,-0.86],[0.96,-0.29],[0,0.86],[-0.33,-0.29],[0.33,-0.29]],e:"01 12 23 34 45 50 06 62 27 76 65 57 74",t:-122},
  {k:"basket",n:"The Basket",q:"All your eggs should not be in it",p:[[-0.58,0.82],[-0.85,-0.2],[-0.41,-0.2],[-0.27,-0.82],[0.27,-0.82],[0.41,-0.2],[0.85,-0.2],[0.58,0.82]],e:"01 12 23 34 45 56 67 70 02 25 57",t:-80},
  {k:"gift",n:"The Present",q:"You are not to shake it",p:[[0,-0.26],[-0.44,-0.53],[-0.18,-0.77],[0.18,-0.77],[0.44,-0.53],[0.64,-0.26],[0.64,0.77],[0,0.77],[-0.64,0.77],[-0.64,-0.26]],e:"01 12 20 03 34 40 05 56 67 78 89 90 07",t:-140},
  {k:"windmill",n:"The Windmill",q:"It waves its arms and stays where it is",p:[[0,-0.16],[-0.16,-0.96],[0.16,-0.96],[0.77,0.11],[0.59,0.4],[0.29,0.96],[-0.29,0.96],[-0.59,0.4],[-0.77,0.11]],e:"01 12 20 03 34 40 05 56 60 07 78 80",t:118},
  {k:"can",n:"The Watering Can",q:"It makes a small rain",p:[[0.49,-0.27],[-0.25,-0.27],[-0.25,0.24],[-0.93,-0.36],[-0.67,-0.62],[-0.25,0.62],[0.49,0.62],[0.93,0.12]],e:"01 12 23 34 42 25 56 60 07 76",t:134}];
const lines=e=>e.split(' ').map(q=>[parseInt(q[0],36),parseInt(q[1],36)]);
for(const o of [...REAL,...SECRET,...INV])o.e=lines(o.e);
const SIGNS=['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'],ALL=60;
/* ---- what is kept, in this window: the real ones found and the day of the last, the invented ones, and a drawing left half done ---- */
const KEY='ww.stars',day=()=>{const d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/864e5)};
let K={own:[],inv:[],last:0,at:null,gold:true};
function read(){
 let o=null;try{o=JSON.parse(localStorage.getItem(KEY))}catch{}
 /* until 0.39 constellations hid among the stars of the Wall: those found then count */
 if(!o){try{const b=JSON.parse(localStorage.getItem('ww.sky'))?.book;if(b?.length)o={own:b}}catch{}}
 K={own:(o?.own||[]).filter((k,i,l)=>l.indexOf(k)===i&&REAL.some(r=>r.k===k)),inv:(o?.inv||[]).filter((k,i,l)=>l.indexOf(k)===i&&INV.some(r=>r.k===k)),last:+o?.last||0,at:o?.at?.k?o.at:null,gold:o?.gold!==false}}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(K))}catch{}};
let round=0;read();addEventListener('storage',e=>{if(e.key===KEY)read()});
const of=k=>REAL.find(o=>o.k===k)||INV.find(o=>o.k===k),has=k=>K.own.includes(k)||K.inv.includes(k);
return {REAL,SECRET,INV,SIGNS,ALL,read,of,has,
 get own(){return K.own},get inv(){return K.inv},
 get gold(){return K.gold},set gold(v){K.gold=v;save()},
 /* parts of the ring in gold: five to a sign */
 total:()=>Math.min(ALL,K.own.length+K.inv.length),
 all:()=>K.own.length>=REAL.length,
 /* the real one to find now. It waits until it is found, and the next comes the day after: null until then, and when none is left */
 tonight:()=>K.last>=day()?null:REAL.find(o=>!K.own.includes(o.k))||null,
 waits:()=>K.last>=day()&&K.own.length<REAL.length,
 /* the invented one that comes next; when all are found, they come round again */
 invented:()=>INV.find(o=>!K.inv.includes(o.k))||INV[round%INV.length],
 /* a drawing half done, kept for the next time */
 half:k=>K.at?.k===k&&Array.isArray(K.at.path)?K.at.path:[],keep(k,path){K.at={k,path};save()},
 /* true when it was not found before */
 found(k){if(has(k)){round++;K.at=null;save();return false}if(REAL.some(o=>o.k===k)){K.own.push(k);K.last=day()}else K.inv.push(k);K.at=null;save();return true}}})();
