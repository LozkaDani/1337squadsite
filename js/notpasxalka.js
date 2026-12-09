const easterEgg = document.querySelector(".pashalka");

function revealEasterEgg() {
	document.body.innerHTML = '<img style="width: 100vw; height: 100vh;" src="assets/background/a.jpg" alt="">';
	console.log("Вы нашли пасхалку! (и смех и грех...)");
	alert("Вы нашли пасхалку! (и смех и грех...)");
}

easterEgg.addEventListener("click", revealEasterEgg);
easterEgg.addEventListener("keydown", (event) => {
	if (event.key === "Enter" || event.key === " ") {
		event.preventDefault();
		revealEasterEgg();
	}
});
