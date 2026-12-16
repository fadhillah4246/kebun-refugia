
const spotData = {
  "gazebo-taman": {
    name: "Gazebo Taman",
    photo: "assets/gazebo-taman.svg"
  },
  "spot-foto-cinta": {
    name: "Spot Foto Cinta",
    photo: "assets/spot-foto-cinta.svg"
  },
  "spot-foto-kupu-kupu": {
    name: "Spot Foto Kupu-Kupu",
    photo: "assets/spot-foto-kupu-kupu.svg"
  },
  "spot-foto-kursi-estetik": {
    name: "Spot Foto Kursi Aesthetic",
    photo: "assets/spot-foto-kursi-estetik.svg"
  },
  "area-ayunan-taman": {
    name: "Area Ayunan Taman",
    photo: "assets/area-ayunan-taman.svg"
  },
  "taman-kelinci": {
    name: "Area Taman Kelinci",
    photo: "assets/taman-kelinci.svg"
  },
  "kolam-renang-refugia": {
    name: "Area Kolam Renang",
    photo: "assets/kolam-renang-refugia.svg"
  },
  "taman-bermain-ceria": {
    name: "Area Taman Bermain",
    photo: "assets/taman-bermain-ceria.svg"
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
