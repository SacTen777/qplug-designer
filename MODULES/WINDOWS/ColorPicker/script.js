

//const { ipcMain } = require('electron');
//const { ipcRenderer } = require('electron');

const pickr = Pickr.create({
    el: '.color-picker',
    theme: 'monolith',
    default: '#424242ff',
    
    inline: true,       
    showAlways: true,
    defaultRepresentation: 'HEXA',

    components: {
        preview: false, 
        opacity: true,
        hue: true,

        interaction: {
            hex: false,
            rgba: false,
            input: true,
            save: true
        }
    },
    i18n: {
        'btn:save': 'Okay'
    }
});

pickr.setColorRepresentation('HEXA')

var colorValue = "";

function getColor() {
    return colorValue;
}

const forceHexaInput = () => {
    const input = document.querySelector('.pcr-result');;
    if (input) {
        input.value = pickr.getColor().toHEXA().toString();
    }
};

pickr.on('change', (color) => {
    colorValue = color.toHEXA().toString();
    forceHexaInput();
    console.log(`Gewählter HEX-Wert: ${colorValue}`);
});

pickr.on('save', (color, instance) => {
    if (color) {
        colorValue = color.toHEXA().toString();
    }
    setColor(); // Sendet die Farbe an IPC
});

function setPickerColor(hexCode) {
    pickr.setColor(hexCode, true);
    //colorValue = hexCode;
    console.log(`Picker extern auf Farbe gesetzt: ${hexCode}`);
}

setTimeout(() => {
    document.querySelector('.pcr-save').innerText = 'OK';
    //setPickerColor('#00bcd4');
}, 1000);



document.addEventListener('keydown', function (event) {
    if (event.key === 'Enter') {
        setColor();
    }
})


function setColor() {
    ipcRenderer.send('setColor');
}