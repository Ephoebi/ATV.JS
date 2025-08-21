function maiorNumero(a, b) {
    return Math.max(a, b);
}

document.getElementById("btn").addEventListener("click", () => {
    let resultado = maiorNumero(10, 25);
    document.getElementById("resultado").textContent = "O maior número é " + resultado;
    console.log("O maior número é " + resultado);
});