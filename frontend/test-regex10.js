
let text = ' P r o d u c t o   c o n   F D E   e n   v a l o r a c i ó n   d u r a n t e';
let normal = 'Juan y Ana y a veces e s malo';

// Require either start/end of string, or 2+ spaces around the spaced word!
let re = /(?<=^| {2,})(?:[a-zA-ZáéíóúÁÉÍÓÚñÑ] ){1,}[a-zA-ZáéíóúÁÉÍÓÚñÑ](?=$| {2,})/g;

function fixKerning(str) {
    return str.replace(re, (match) => {
        return match.replace(/ /g, '');
    });
}

console.log('Spaced:', fixKerning(text));
console.log('Normal:', fixKerning(normal));

