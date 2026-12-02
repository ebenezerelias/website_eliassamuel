// Shared document definition: browser download and PDF rendering checks.
(function(root) {
  function definition(data, labels, lang) {
    const tamil = lang === 'ta';
    return {
      info: {title: tamil ? 'எலியாஸ் சாமுவேலின் நினைவுகள்' : 'Memories of Elias Samuel'},
      pageSize: 'A4', pageMargins: [44, 44, 44, 48],
      defaultStyle: {font:'Baloo', fontSize:11, lineHeight:1.3, color:'#392d22'},
      content: [
        {text: tamil ? 'எலியாஸ் சாமுவேலின் நினைவாக' : 'Remembering Elias Samuel', fontSize:22, bold:true, color:'#8a5a20', margin:[0,0,0,8]},
        {text: tamil ? 'தனிப்பட்ட நினைவுகள்' : 'Personal memories', color:'#746655', margin:[0,0,0,24]},
        ...['name','contact','connection','memory','impact','remember'].flatMap(key => [
          {text:labels[key], bold:true, margin:[0,12,0,5], headlineLevel:1},
          {text:data[key].trim() ? data[key] : (tamil ? '(பதிலளிக்கப்படவில்லை)' : '(Not answered)'), margin:[0,0,0,10]}
        ])
      ],
      footer: (page,total) => ({text:`${page} / ${total}`, alignment:'center', fontSize:9, color:'#746655', margin:[0,15,0,0]}),
      pageBreakBefore: (node, following) => node.headlineLevel === 1 && following.length === 0
    };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {definition};
  else root.MemoriesPdf = {definition};
})(typeof window === 'undefined' ? globalThis : window);
