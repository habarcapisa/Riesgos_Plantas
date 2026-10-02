
let textMixed = 'Juan y Ana y a veces e s malo';
let re = /(?:\b|(?<= {2,}))(?:[a-zA-ZáéíóúÁÉÍÓÚñÑ] ){1,}[a-zA-ZáéíóúÁÉÍÓÚñÑ](?:\b|(?= {2,}))/g;

let fixed = textMixed.replace(re, (match) => {
    return match.replace(/ /g, '');
});

console.log('Fixed:', fixed);

