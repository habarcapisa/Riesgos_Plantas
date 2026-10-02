
let textMixed = 'El producto P r o d u c t o   c o n   F D E es malo y a veces b a s u r a';

// We want to match sequences of at least 2 single characters separated by spaces.
// For example: 'P r o d u c t o'
// Note: 'c o n' -> 'c o n'
// Note: 'a b' -> 'a b'
// We can find these by looking for: \b(?:\w ){2,}\w\b
// Actually, in JS \w includes numbers, but that's fine.
let re = /\b(?:[a-zA-ZáéíóúÁÉÍÓÚñÑ] ){2,}[a-zA-ZáéíóúÁÉÍÓÚñÑ]\b/g;

let fixed = textMixed.replace(re, (match) => {
    return match.replace(/ /g, '');
});

console.log('Fixed:', fixed);

