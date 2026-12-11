LiterAddon.tool("смета", c => ({действие:"сообщение",текст:"Итого: "+c.поля.цена*c.поля.штук}));
LiterAddon.exportProfile("compact", c => ({width:640,height:480,fixedAspect:true,quality:"low"}));

