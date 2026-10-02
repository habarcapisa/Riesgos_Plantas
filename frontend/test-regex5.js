
let textMixed = 'El producto P r o d u c t o   c o n   F D E   y a   v e c e s   e s   m a l o';
let re = /(?:\b|(?<= {2,}))(?:[a-zA-ZáéíóúÁÉÍÓÚñÑ] ){1,}[a-zA-ZáéíóúÁÉÍÓÚñÑ](?:\b|(?= {2,}))/g;

let fixed = textMixed.replace(re, (match) => {
    return match.replace(/ /g, '');
});

console.log('Fixed:', fixed);

