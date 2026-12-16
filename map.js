
const spotData = {
  "gazebo-taman": {
    name: "Gazebo Taman",
    photo: "assets/gazebo%20refugia.png"
  },
  "spot-foto-cinta": {
    name: "Spot Foto Cinta",
    photo: "assets/spot%20foto%20cinta%20refugia.png"
  },
  "spot-foto-kupu-kupu": {
    name: "Spot Foto Kupu-Kupu",
    photo: "assets/spot%20foto%20kupu-kupu%20refugia.png"
  },
  "spot-foto-kursi-estetik": {
    name: "Spot Foto Kursi Aesthetic",
    photo: "assets/spot%20foto%20kursi%20aestetic.png"
  },
  "area-ayunan-taman": {
    name: "Area Ayunan Taman",
    photo: "assets/area%20ayunan%20taman.png"
  },
  "taman-kelinci": {
    name: "Area Taman Kelinci",
    photo: "assets/area%20taman%20kelinci.png"
  },
  "kolam-renang-refugia": {
    name: "Area Kolam Renang",
    photo: "assets/are%20kolam%20renang.png"
  },
  "taman-bermain-ceria": {
    name: "Area Taman Bermain",
    photo: "assets/area%20taman%20bermain.png"
  }
};

const spotDialog = document.getElementById("spot-dialog");

if (spotDialog) {
  document.querySelectorAll(".map-pin").forEach((pin) => {
    pin.addEventListener("click", () => {
      const spot = spotData[pin.dataset.spot];
      if (!spot) return;

      document.getElementById("spot-photo").src = spot.photo;
      document.getElementById("spot-photo").alt = spot.name;
      document.getElementById("spot-name").textContent = spot.name;

      spotDialog.showModal();
    });
  });

  document.getElementById("spot-close").addEventListener("click", () => {
    spotDialog.close();
  });

  spotDialog.addEventListener("click", (event) => {
    if (event.target === spotDialog) spotDialog.close();
  });
}
