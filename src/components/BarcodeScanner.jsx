import React, { useEffect } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";

const BarcodeScanner = ({ onScan }) => {

  useEffect(() => {

    const scanner = new Html5QrcodeScanner(
      "reader",
      {
        fps: 10,
        qrbox: 250,

        videoConstraints: {
          facingMode: {
            ideal: "environment"
          }
        }
      },
      false
    );

    scanner.render(
      (decodedText) => {
        onScan(decodedText);
      },
      (errorMessage) => {
        // Ignorar errores de lectura
      }
    );

    return () => {
      scanner.clear().catch(() => {});
    };

  }, [onScan]);

  return (
    <div style={{ marginTop: "10px" }}>
      <div id="reader"></div>
    </div>
  );
};

export default BarcodeScanner;

