// Positions and movement are in world-space metres. Obstacles remain owned by the level.
const X0=-10.4, X1=10.4, Z0=-110, Z1=11;
const clamp=(a,lo,hi)=>Math.max(lo, Math.min(a,hi));
const gap=(v,lo,hi)=>v<lo ? v-lo : v>hi ? v-hi : 0;
function direction(x,z) {
  const d=Math.sqrt(x*x+z*z);
  return d>1e-6 ? {x:x/d,z:z/d} : {x:0,z:0};
}

export function createNav(obstacles) {
  function free(x,z,r=.34) {
    if(x<X0+r || x>X1-r || z<Z0+r || z>Z1-r) return false;
    const radius2=r*r-1e-9;
    for(const b of obstacles){
      if(b.disabled || z<b.z0-r || z>b.z1+r) continue;
      const dx=gap(x,b.x0,b.x1), dz=gap(z,b.z0,b.z1);
      if(dx*dx+dz*dz<radius2 || (!dx&&!dz))return false;
    }
    return true;
  }

  function step(pos,dx,dz,r=.34) {
    // Short sweeps stop high speeds or dropped frames from skipping a thin gate.
    const n=Math.max(1,Math.ceil(Math.sqrt(dx*dx+dz*dz)/Math.max(.08,r*.59)));
    dx/=n; dz/=n;
    for(let i=0;i<n;i++) {
      let x=pos.x+dx, z=pos.z+dz;
      for(let pass=0;pass<5;pass++) {
        x=clamp(x,X0+r,X1-r); z=clamp(z,Z0+r,Z1-r);
        let moved=false;
        for(const b of obstacles) {
          if(b.disabled || z<=b.z0-r || z>=b.z1+r || x<=b.x0-r || x>=b.x1+r)continue;
          const u=gap(x,b.x0,b.x1),v=gap(z,b.z0,b.z1),dd=u*u+v*v;
          if(dd>=r*r-1e-10)continue;
          moved=true;
          if(dd>1e-13) {
            const k=(r+1e-7)/Math.sqrt(dd)-1;
            x+=k*u; z+=k*v;
          } else {
            // Handle teleports or a gate that has just closed on the actor.
            const min=Math.min(x-b.x0,b.x1-x,z-b.z0,b.z1-z);
            if(min===x-b.x0)x=b.x0-r;
            else if(min===b.x1-x)x=b.x1+r;
            else if(min===z-b.z0)z=b.z0-r;
            else z=b.z1+r;
          }
        }
        if(!moved)break;
        if(pass===4 && !free(x,z,r) && free(pos.x,pos.z,r))return pos;
      }
      pos.x=clamp(x,X0+r,X1-r);pos.z=clamp(z,Z0+r,Z1-r);
    }
    return pos;
  }

  function ray(origin,dir,limit=100) {
    const {x,y,z}=origin;
    if(dir.y<0 && y>=0)limit=Math.min(limit,-y/dir.y);
    // A tiny positive denominator keeps parallel rays on box faces well-defined.
    const ix=1/(dir.x || 1e-30), iy=1/(dir.y || 1e-30), iz=1/(dir.z || 1e-30);
    for(const b of obstacles){
      if(b.disabled)continue;
      if(!dir.x && (x<b.x0 || x>b.x1))continue;
      if(!dir.z && (z<b.z0 || z>b.z1))continue;
      if(!dir.y && (y<0 || y>b.h))continue;
      const ax=(b.x0-x)*ix, bx=(b.x1-x)*ix, az=(b.z0-z)*iz, bz=(b.z1-z)*iz;
      const ay=-y*iy, by=(b.h-y)*iy;
      const near=Math.max(0,Math.min(ax,bx),Math.min(az,bz),Math.min(ay,by));
      if(near>=limit)continue;
      const far=Math.min(dir.x ? Math.max(ax,bx) : Infinity,
                         dir.z ? Math.max(az,bz) : Infinity,
                         dir.y ? Math.max(ay,by) : Infinity);
      if(far>=near)limit=near;
    }
    return limit;
  }

  // Both endpoints are walkable. A swept disc hits a rectangle through its
  // interior or when a corner is within one radius of the segment.
  function clear(x,z,tx,tz,r) {
    const dx=tx-x,dz=tz-z, length2=dx*dx+dz*dz;
    if(length2<1e-10)return true;
    const loX=Math.min(x,tx)-r,hiX=Math.max(x,tx)+r;
    const loZ=Math.min(z,tz)-r,hiZ=Math.max(z,tz)+r;
    const cap=(r*r-1e-9)*length2;
    for(const b of obstacles){
      if(b.disabled || b.z1<=loZ || b.z0>=hiZ || b.x1<=loX || b.x0>=hiX)continue;
      const x0=b.x0-x,x1=b.x1-x,z0=b.z0-z,z1=b.z1-z;
      const a=x0*dz-z0*dx, c=x1*dz-z0*dx, e=x0*dz-z1*dx, f=x1*dz-z1*dx;
      if(Math.min(a,c,e,f)<=0 && Math.max(a,c,e,f)>=0 &&
         x0<=Math.max(dx,0) && x1>=Math.min(dx,0) && z0<=Math.max(dz,0) && z1>=Math.min(dz,0))return false;
      if(a*a<cap){const t=x0*dx+z0*dz;if(t>0&&t<length2)return false;}
      if(c*c<cap){const t=x1*dx+z0*dz;if(t>0&&t<length2)return false;}
      if(e*e<cap){const t=x0*dx+z1*dz;if(t>0&&t<length2)return false;}
      if(f*f<cap){const t=x1*dx+z1*dz;if(t>0&&t<length2)return false;}
    }
    return true;
  }

  // A sparse field of visible corners gives the entire horde the same shortest
  // paths without forcing movement to follow grid-aligned stair steps.
  const graphs=new Map(), gates=obstacles.filter(b=>b.gate || 'disabled' in b);
  const gateState=()=>gates.reduce((mask,b)=>2*mask+(b.disabled?1:0),0);
  let lastGates=gateState();
  function reset(){graphs.clear();lastGates=gateState();}

  function graph(r) {
    if(graphs.has(r))return graphs.get(r);
    const points=[], pad=r+.044;
    for(const b of obstacles) {
      if(b.disabled)continue;
      for(const x of [b.x0-pad,b.x1+pad])for(const z of [b.z0-pad,b.z1+pad]){
        if(!free(x,z,r))continue;
        const p={x,z,edges:[]};
        for(let j=0;j<points.length;j++){
          const q=points[j];
          if(!clear(x,z,q.x,q.z,r))continue;
          const d=Math.sqrt((q.x-x)**2+(q.z-z)**2);
          p.edges.push(j,d);q.edges.push(points.length,d);
        }
        points.push(p);
      }
    }
    const result={points,fields:new Map()};
    graphs.set(r,result);
    return result;
  }

  function field(g,x,z,r) {
    const key=Math.round(x*5)*2048+Math.round(z*5);
    if(g.fields.has(key))return g.fields.get(key);
    const p=g.points, n=p.length;
    const costs=new Float64Array(n), done=new Uint8Array(n);
    for(let i=0;i<n;i++){
      const q=p[i];
      costs[i]=clear(q.x,q.z,x,z,r) ? Math.sqrt((x-q.x)**2+(z-q.z)**2) : Infinity;
    }
    for(let j=0;j<n;j++) {
      let k=-1,cost=Infinity;
      for(let i=0;i<n;i++)if(!done[i] && costs[i]<cost){k=i;cost=costs[i];}
      if(k<0)break;
      done[k]=1;
      const edges=p[k].edges;
      for(let i=0;i<edges.length;i+=2) {
        const id=edges[i], candidate=cost+edges[i+1];
        if(candidate<costs[id])costs[id]=candidate;
      }
    }
    if(g.fields.size>=15)g.fields.delete(g.fields.keys().next().value);
    g.fields.set(key,costs);
    return costs;
  }

  function route(pos,target,r=.34) {
    const {x,z}=pos;
    let tx=target.x,tz=target.z;
    if(!free(tx,tz,r)){
      const p=step({x:tx,z:tz},0,0,r);
      tx=p.x;tz=p.z;
    }
    if(clear(x,z,tx,tz,r))return direction(tx-x,tz-z);
    if(lastGates!==gateState())reset();
    const g=graph(r), costs=field(g,tx,tz,r);
    let best=Infinity,point=null;
    for(let i=0;i<costs.length;i++){
      if(costs[i]>=best)continue;
      const q=g.points[i];
      const d=Math.sqrt((q.x-x)**2+(q.z-z)**2);
      if(d<.018 || d+costs[i]>=best+.001)continue;
      if(clear(x,z,q.x,q.z,r)){
        best=d+costs[i];point=q;
      }
    }
    return point ? direction(point.x-x,point.z-z) : {x:0,z:0};
  }
  return {step,free,route,ray,reset};
}
