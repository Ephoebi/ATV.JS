function nome() {
    let a = prompt("Qual é o seu nome?");
    console.log("Boas Vindas " + a);
}

document.getElementById("btn").addEventListener("click", nome);