// Lo que la versión web tiene de suyo: su CSS, encima del de easy-ui. Los componentes son
// los mismos que en el terminal.
export const css: string = `
body{padding:0}
.ui-screen{height:100dvh;min-height:0;padding:0 1rem .5rem;gap:.4rem;flex-wrap:nowrap}
.ui-screen>.ui-col,.ui-screen>ui-c>.ui-col{width:100%}
.ui-col:has(.ui-box){flex:1 1 0;min-height:0;width:100%}
.ui-box{flex:1 1 0;min-height:0!important;width:100%}
.ui-box>.ui-body{min-height:0;display:flex;flex-direction:column}
.ui-box .ui-table{flex:1 1 0;height:auto!important;min-height:6rem}
.ui-pressable{width:auto;border-radius:1rem}
.ui-pressable:hover{background:var(--ui-selection)}
.ficha{flex:1 1 0;min-height:0;flex-wrap:nowrap!important;align-items:stretch;width:100%}
.ficha>ui-c>*{height:100%}
@media(max-width:50rem){
  .ui-screen{height:auto;min-height:100dvh;padding:0 .5rem .5rem}
  .ficha{flex-wrap:wrap!important}.ficha>ui-c>*{width:100%!important;height:auto}
  .ui-col:has(.ui-box),.ui-box,.ficha{flex:none!important}
  .ui-box .ui-table{flex:none;height:auto!important;max-height:65dvh}
  .ui-tabs{scrollbar-width:none}
}
`
