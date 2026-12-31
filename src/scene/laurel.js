// Original AI Awards Studio graphic.
export function laurel(c,x,y,side,scale=1){
 c.save();c.translate(x,y);c.scale(side*scale,scale);
 c.strokeStyle='#bd9356';c.lineWidth=1.7;c.beginPath();c.moveTo(48,102);c.quadraticCurveTo(-8,25,4,-91);c.stroke();
 for(let i=0;i<7;i++){
  const v=i/6,yy=82-v*162,xx=4+34*(1-v)*(1-v);
  for(const sign of [-1,1]){
   c.save();c.translate(xx,yy);c.rotate(sign*(.62+.28*v));
   const grad=c.createLinearGradient(-7,0,8,0);grad.addColorStop(0,'#82602d');grad.addColorStop(.45,'#f6d59a');grad.addColorStop(1,'#a47b40');c.fillStyle=grad;
   c.beginPath();c.moveTo(0,3);c.bezierCurveTo(-12,-7,-11,-22,0,-31);c.bezierCurveTo(12,-22,12,-7,0,3);c.fill();c.restore();
  }
 }
 c.restore();
}
