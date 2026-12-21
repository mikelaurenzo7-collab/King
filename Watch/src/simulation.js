// Browser and private host share this adapter. The client sends intent only.
function stepWorld(state, orders) {
  let buttons=0;
  for(let h=0;h<3;h++) {
    const cmd=orders[h];
    if(cmd) {
      Walk(state,h,cmd[0],cmd[1]);
      if(cmd[2]) buttons |= 1<<h;
    } else {
      const goal=BotGoal(state,h);
      const x=GoalX(state,h,goal)-state[X0+h], z=GoalZ(state,h,goal)-state[Z0+h];
      const n=Math.max(120,Math.hypot(x,z));
      const speed=state[Carrier]===h ? 78 : 68;
      Walk(state,h,Math.round(speed*x/n),Math.round(speed*z/n));
      if(BotButton(state,h)) buttons|=1<<h;
    }
  }
  Step(state,buttons);
}
