
let textMixed = 'El producto P r o d u c t o   c o n   F D E   e n   m e r c a d o';
let re = /(?:\b|(?<= {2,}))(?:[a-zA-ZáéíóúÁÉÍÓÚñÑ] ){1,}[a-zA-ZáéíóúÁÉÍÓÚñÑ](?:\b|(?= {2,}))/g;

let fixed = textMixed.replace(re, (match) => {
    return match.replace(/ /g, '');
});

console.log('Fixed:', fixed);

