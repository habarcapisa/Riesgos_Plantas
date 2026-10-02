
let text = ' P r o d u c t o   c o n   F D E   e n   v a l o r a c i ó n   d u r a n t e';
let normal = 'Juan y Ana y a veces';

function fixKerning(str) {
    // Detect if there is at least one 4-letter spaced word
    if (/(?:[a-zA-ZáéíóúÁÉÍÓÚñÑ] ){3,}[a-zA-ZáéíóúÁÉÍÓÚñÑ]/.test(str)) {
        // If so, it's a kerning string!
        // We can safely remove all single spaces between letters.
        return str.replace(/(?<=[a-zA-ZáéíóúÁÉÍÓÚñÑ]) (?=[a-zA-ZáéíóúÁÉÍÓÚñÑ])/g, '');
    }
    return str;
}

console.log('Spaced:', fixKerning(text));
console.log('Normal:', fixKerning(normal));

