
let text = ' P r o d u c t o   c o n   F D E   e n   v a l o r a c i ó n   d u r a n t e;
const kerningRe = /(?<=^| {2,}|\b)(?:[a-zA-ZáéíóúÁÉÍÓÚñÑ] ){1,}[a-zA-ZáéíóúÁÉÍÓÚñÑ](?=$| {2,}|\b)/g;

console.log(text.replace(kerningRe, (match) => match.replace(/ /g, '')));

