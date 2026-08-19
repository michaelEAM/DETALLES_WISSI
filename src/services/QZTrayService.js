import qz from "qz-tray";

const NOMBRE_IMPRESORA = "POS";

const QZTrayService = {

    conectar: async function () {

        if (qz.websocket.isActive()) {
            console.log("🟢 QZ Tray ya está conectado");
            return true;
        }

        try {

            console.log("🔵 Conectando con QZ Tray...");

            await qz.websocket.connect();

            console.log("✅ QZ Tray conectado");

            return true;

        } catch (error) {

            console.error("❌ Error conectando con QZ Tray:", error);

            throw new Error(
                "No se pudo conectar con QZ Tray. " +
                "Verifica que QZ Tray esté instalado y abierto."
            );
        }
    },

    obtenerImpresora: async function () {

        await this.conectar();

        try {

            const impresoras = await qz.printers.find();

            console.log(
                "🖨️ Impresoras encontradas:",
                impresoras
            );

            const impresora = impresoras.find(
                nombre =>
                    nombre.toLowerCase() ===
                    NOMBRE_IMPRESORA.toLowerCase()
            );

            if (!impresora) {

                throw new Error(
                    `No se encontró la impresora "${NOMBRE_IMPRESORA}".`
                );
            }

            console.log(
                "✅ Impresora POS encontrada:",
                impresora
            );

            return impresora;

        } catch (error) {

            console.error(
                "❌ Error buscando impresora:",
                error
            );

            throw error;
        }
    },

    imprimir: async function (ticket) {

        try {

            console.log("🖨️ Iniciando impresión...");

            const impresora =
                await this.obtenerImpresora();

            console.log(
                "🖨️ Impresora seleccionada:",
                impresora
            );

            const config =
                qz.configs.create(impresora);

            const data = [
                {
                    type: "raw",
                    format: "command",
                    flavor: "plain",
                    data: ticket
                }
            ];

            console.log(
                "📄 Enviando ticket a la impresora..."
            );

            await qz.print(config, data);

            console.log(
                "✅ Ticket enviado correctamente"
            );

            return true;

        } catch (error) {

            console.error(
                "❌ Error imprimiendo:",
                error
            );

            throw error;
        }
    },

    desconectar: async function () {

        try {

            if (qz.websocket.isActive()) {

                await qz.websocket.disconnect();

                console.log(
                    "🔌 QZ Tray desconectado"
                );
            }

        } catch (error) {

            console.error(
                "❌ Error desconectando QZ Tray:",
                error
            );
        }
    }
};

export default QZTrayService;
