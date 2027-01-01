// A small pixel landscape. Both palettes share the same contours and tree positions.
export function landscape(night = false) {
  const [sky, cloud, sun, snow, far, ridge, pine, ink, water, light] = night
    ? ['#191b20','#303540','#ffda94','#858d9d','#515a6a','#3c4554','#292f3c','#101217','#242c37','#ffb55e']
    : ['#fcfbf8','#edece7','#ff8646','#eeefeb','#cbd1d0','#99a5a6','#596969','#242e30','#e5eae7','#ff984f']
  let seed = 431
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const round = Math.round
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 112" shape-rendering="crispEdges">'
  function rect(x,y,w,h,c) {
    svg += `<path fill="${c}" d="M${round(x)} ${round(y)}h${round(w)}v${round(h)}h-${round(w)}z"/>`
  }
  function line(x,y,u,v,c) {
    let d = Math.max(Math.abs(u-x),Math.abs(v-y))
    for(let n=0;n<=d;n++) rect(x+(u-x)*n/d,y+(v-y)*n/d,1,1,c)
  }
  function tree(x,y,h,c) {
    rect(x,y-h,1,h,c)
    for(let k=2;k<h-1;k++) {
      const width = Math.floor(k*.19*(.58+random()*.62))
      rect(x-width,y-h+k,width*2+1,1,c)
    }
  }
  function hills(points,bottom,c,trees=0) {
    for(let i=1;i<points.length;i++) {
      const [x0,y0] = points[i-1], [x1,y1] = points[i]
      for(let x=x0;x<x1;x++) {
        const y = round(y0+(y1-y0)*(x-x0)/(x1-x0) + random()*1.6)
        rect(x,y,1,bottom-y,c)
        if(trees && random()<.53) tree(x,y+1,3+round(trees*random()),c)
      }
    }
  }
  if(night) for(let i=0;i<54;i++) rect(20+random()*280,random()*66,1,1,i%3?far:snow)
  for(let y=-14;y<=14;y++){
    const r = round(Math.sqrt(202-y*y))
    rect(182-r,36+y,2*r+1,1,sun)
  }
  for(const [x,y,w] of [[54,44,26],[111,24,22],[190,38,22],[240,22,30],[156,46,22],[269,30,12]]){
    rect(x,y,w,1,cloud)
    rect(x+w*.32,y-1,w*.5,1,cloud)
    rect(x+w*.4,y-2,w*.2,1,cloud)
  }
  for(const [x,y] of [[134,39],[145,34],[151,40]]) {
    line(x-2,y,x,y+1,night?snow:ink)
    line(x,y+1,x+2,y-1,night?snow:ink)
  }
  hills([[9,87],[44,68],[51,70],[90,43],[97,47],[108,39],[117,46],[122,45],[140,57],[149,54],[170,66],[203,49],[213,51],[241,35],[251,40],[270,30],[300,48]],89,far)
  for(const [x,y,size] of [[90,44,9],[108,40,14],[241,36,8],[270,31,13]]){
    for(let n=-size;n<size;n++) {
      const top=round(y+Math.abs(n)*.69)
      rect(x+n,top,1,1+round((size-Math.abs(n))*(n<0?.79:.35)*random()),snow)
    }
  }
  hills([[0,93],[53,77],[80,58],[99,68],[107,65],[147,78],[171,81],[197,73],[227,57],[246,61],[300,41]],95,ridge,3)
  hills([[24,97],[67,84],[102,79],[131,87],[157,89],[182,90],[213,78],[246,78],[285,58],[300,60]],99,pine,7)
  rect(0,91,300,21,water)
  for(let i=0;i<96;i++) rect(random()*285,92+random()*20,1+random()*11,1,i%4?sky:far)
  for(let i=0;i<22;i++) rect(169+random()*18,92+random()*19,2+random()*9,1,i%3?light:sky)
  hills([[0,110],[32,102],[44,103],[69,94],[84,94],[119,101],[155,112]],113,ink)
  hills([[199,101],[215,95],[233,92],[255,92],[290,81],[300,78]],102,ink)
  hills([[218,112],[263,105],[283,95],[300,88]],113,ink)
  for(const [x,y,h] of [[35,106,12],[52,103,21],[66,99,17],[75,98,29],[84,97,19],[96,99,11],[109,101,9],[214,97,14],[221,96,23],[260,92,27],[269,91,40],[279,88,32],[288,88,57],[297,83,41]]) tree(x,y,h,ink)
  // Gabled cabin with a lit window and chimney smoke.
  rect(228,81,26,13,ink)
  rect(248,70,3,10,ink)
  for(let n=0;n<=10;n++){
    rect(235-n,72+n,17+2*n,1,ink)
    rect(235-n,73+n,1,1,snow)
    rect(236+n,73+n,15,1,pine)
  }
  rect(230,84,9,8,pine)
  rect(233,85,4,7,ink)
  rect(234,86,2,3,light)
  for(let x of [243,249]) rect(x,85,4,4,light)
  for(let i=0;i<4;i++) rect(248+i*2,67-i*3,2+i,1,night?far:cloud)
  svg += `<defs><linearGradient id="fade"><stop stop-color="${sky}"/><stop offset="1" stop-color="${sky}" stop-opacity="0"/></linearGradient></defs><path fill="url(#fade)" d="M0 0h57v112H0z"/></svg>`
  return svg.replace(/"\/><path fill="(#[a-f0-9]+)" d="/g, (match, color, i) => {
    const prev = svg.lastIndexOf('<path fill="', i)
    return svg.startsWith('<path fill="'+color+'"', prev) ? '' : match
  })
}
