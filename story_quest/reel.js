// Voice, illustration, animation, optional focus point. Same media as the reading path.
window.storyReel = route => [
  ['rain','alley','quiet'],
  ['gate','alley','quiet',.226,.50],
  ['empty','alley','quiet'],
  ['two','moon','quiet'],
  ['moon','moon','quiet',.54,.835],
  ['hello','moon','reveal'],
  ['pip','moon','reveal'],
  ['splash','memory','lost'],
  ['mirror','memory','lost'],
  ['lost','memory','lost'],
  ['remember','map','map'],
  ['way','map','map'],
  ['back','map','map',.65,.709],
  ['next','map','map',.30,.66],
  ['last','map','map',.20,.73],
  ['open','fork','quiet'],
  ['choose','fork','quiet',route==='sky'?.744:.27,.45],
  [route,route,'waiting'],
  route==='sky'?['star',route,'waiting',.705,.06]:['bell',route,'waiting',.878,.763],
  ['signal',route,'waiting'],
  ['dim',route,'waiting'],
  ['brave',route,'waiting'],
  ['call',route,'waiting'],
  ['shine',route,'shine'],
  ['reunion',route,'shine'],
  [route==='sky'?'lights':'petals',route,'shine'],
  ['gift',route,'shine'],
  ['promise',route,'shine']
];

// Frame the pair together for the reveal, then move closer as Pip confides in Luna.
// Interactive search shots always return to the full illustration.
;(() => {
  const shots = {
    rain:[1.15,.68,.48], empty:[1.12,.62,.67], two:[1.095,.49,.40],
    hello:[1.26,.47,.69], pip:[1.36,.57,.54],
    mirror:[1.10,.51,.66], lost:[1.32,.64,.52],
    remember:[1.06,.49,.37], way:[1.07,.53,.77],
    open:[1.15,.5,.64], signal:[1.12,.53,.47], dim:[1.29,.51,.49],
    order:[1.16,.39,.50], brave:[1.16,.39,.50], call:[1.16,.39,.50],
    gift:[1.16,.44,.52], promise:[1.24,.47,.52]
  }
  window.storyCamera = key => {
    const [zoom,x,y]=shots[key]||[1,0,0]
    return [zoom,(1-zoom)*x,(1-zoom)*y]
  }
  window.storyMoveTime = key => ({two:2.7,hello:2.8,pip:2.65,lost:2.6,dim:2.3,gift:2.1,promise:2.7}[key]||1.55)
})();
