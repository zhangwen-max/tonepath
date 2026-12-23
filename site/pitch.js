// Normalized autocorrelation, first strong peak with parabolic interpolation.
function pitch(x,sr){
 let mean=0,power=0
 for(let v of x)mean+=v
 mean/=x.length
 for(let i=0;i<x.length;i++){x[i]-=mean;power+=x[i]*x[i]}
 if(power/x.length<0.00004)return null
 const end=Math.min(x.length>>1,Math.ceil(sr/65)),n=x.length-end
 let a=0,b=0
 for(let k=Math.floor(sr/950);k<=end;k++){
   let ab=0,aa=0,bb=0
   for(let i=0;i<n;i++){let u=x[i],v=x[i+k];ab+=u*v;aa+=u*u;bb+=v*v}
   const c=ab/Math.sqrt(aa*bb||1)
   if(b>.87&&b>a&&b>=c&&k>Math.floor(sr/950)+2){
     const lag=k-1+.5*(a-c)/(a-2*b+c)
     return 69+12*Math.log2(sr/lag/440)
   }
   a=b;b=c
 }
 return null
}
function report(data,notes,step){
 return notes.map((note,i)=>{
   const values=data.filter(([t])=>t>i*step+.14&&t<(i+1)*step-.06).map(p=>p[1]-note)
   if(values.length<Math.ceil((step-.2)*9))return null
   const med=values.slice().sort((a,b)=>a-b)[Math.floor(values.length/2)]
   return {offset:Math.round(med*100),hit:Math.round(100*values.filter(v=>Math.abs(v)<=.5).length/values.length)}
 })
}