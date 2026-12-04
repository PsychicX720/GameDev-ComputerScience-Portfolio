/* Decap custom control: keeps the original image and saves only its framing. */
(function () {
  const clamp=(n,min,max,fallback)=>Number.isFinite(Number(n))?Math.min(max,Math.max(min,Number(n))):fallback;
  function crop(value) {
    try { const c=JSON.parse(value || '{}');return {x:clamp(c.x ?? 50,0,100,50),y:clamp(c.y ?? 20,0,100,20),zoom:clamp(c.zoom ?? 2,1,3,2)}; }
    catch { return {x:50,y:20,zoom:2}; }
  }
  const Control=createClass({
    getInitialState:function(){return {src:'',width:0,height:0,error:false};},
    componentDidMount:function(){this.alive=true;this.loadPhoto();this.photoWatch=setInterval(this.loadPhoto,400);},
    componentDidUpdate:function(previous){
      this.loadPhoto();
    },
    componentWillUnmount:function(){this.alive=false;clearInterval(this.photoWatch);},
    loadPhoto:function(){
      const source=this.props.getEntry().getIn(['data','aboutPhoto']);if(source===this.photo)return;this.photo=source;
      this.setState({src:'',width:0,height:0,error:false});
      if(!source)return;
      Promise.resolve(this.props.getAsset(source,this.props.field)).then(asset=>{
        if(this.alive&&this.photo===source)this.setState({src:asset.toString()});
      }).catch(()=>{if(this.alive)this.setState({error:true});});
    },
    save:function(value){this.props.onChange(JSON.stringify(value));},
    start:function(e){
      if(!this.state.width || this.props.isDisabled || e.button>0)return;
      e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
      const c=crop(this.props.value);const size=e.currentTarget.clientWidth;
      const scale=Math.max(size/this.state.width,size/this.state.height)*c.zoom;
      this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,c,overflowX:this.state.width*scale-size,overflowY:this.state.height*scale-size};
    },
    move:function(e){
      if(!this.drag||this.drag.id!==e.pointerId)return;
      const d=this.drag;
      this.save({...d.c,x:d.overflowX>0?clamp(d.c.x-(e.clientX-d.x)/d.overflowX*100,0,100,50):50,y:d.overflowY>0?clamp(d.c.y-(e.clientY-d.y)/d.overflowY*100,0,100,20):50});
    },
    stop:function(){this.drag=null;},
    key:function(e){
      if(this.props.isDisabled)return;
      const deltas={ArrowLeft:[2,0],ArrowRight:[-2,0],ArrowUp:[0,2],ArrowDown:[0,-2]};
      if(!deltas[e.key])return;e.preventDefault();const c=crop(this.props.value),d=deltas[e.key];
      this.save({...c,x:clamp(c.x+d[0],0,100,50),y:clamp(c.y+d[1],0,100,20)});
    },
    render:function(){
      const c=crop(this.props.value),source=this.photo;
      const style={display:'block',width:'100%',height:'100%',objectFit:'cover',objectPosition:c.x+'% '+c.y+'%',transform:'scale('+c.zoom+')',transformOrigin:c.x+'% '+c.y+'%',pointerEvents:'none',userSelect:'none'};
      return h('div',{className:this.props.classNameWrapper,id:this.props.forID},
        h('p',{},source?'Drag your photo inside the circle. Use the slider to zoom. Your framing is saved when you publish.':'Choose an About Photo above to position it here.'),
        source&&h('div',{style:{display:'flex',flexDirection:'column',alignItems:'center',gap:16}},
          h('div',{role:'group','aria-label':'Drag to position About photo',tabIndex:0,onPointerDown:this.start,onPointerMove:this.move,onPointerUp:this.stop,onPointerCancel:this.stop,onLostPointerCapture:this.stop,onKeyDown:this.key,style:{width:200,height:200,maxWidth:'100%',borderRadius:'50%',overflow:'hidden',boxShadow:'0 0 0 2px #f59e42',background:'#20242b',touchAction:'none',cursor:'grab',flexShrink:0}},
            this.state.src&&h('img',{src:this.state.src,alt:'Circular portrait preview',draggable:false,style,onLoad:e=>this.setState({width:e.target.naturalWidth,height:e.target.naturalHeight,error:false}),onError:()=>this.setState({error:true})})),
          this.state.error&&h('p',{role:'alert'},'The photo could not load. Try choosing it again.'),
          h('label',{},'Zoom ',h('input',{type:'range','aria-label':'Portrait zoom',min:1,max:3,step:0.05,value:c.zoom,disabled:this.props.isDisabled,onChange:e=>this.save({...c,zoom:Number(e.target.value)}),style:{maxWidth:'100%',verticalAlign:'middle'}})),
          h('button',{type:'button',disabled:this.props.isDisabled,onClick:()=>this.save({x:50,y:20,zoom:2})},'Reset framing'),
          h('small',{},'You can also focus the circle and use the arrow keys. The website shows this circle at 140 pixels.')));
    }
  });
  CMS.registerWidget('portrait-position',Control);
})();

