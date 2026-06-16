import { GoogleGenerativeAI } from "@google/generative-ai";
import { getProducts } from "./SupabaseService";

const genAI = new GoogleGenerativeAI(
  process.env.REACT_APP_GEMINI_API_KEY
);

export async function preguntarGemini(pregunta) {
  try {

    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash"
    });

    const productos = await getProducts();

    const preguntaLower = pregunta.toLowerCase();

    const resumen = {
      totalProductos: productos.length,

      stockTotal: productos.reduce(
        (total, p) => total + (p.stock || 0),
        0
      ),

      stockBodegaTotal: productos.reduce(
        (total, p) => total + (p.stock_bodega || 0),
        0
      ),

      stockTiendaTotal: productos.reduce(
        (total, p) => total + (p.stock_tienda || 0),
        0
      ),

      valorInventario: productos.reduce(
        (total, p) =>
          total + ((p.stock || 0) * (p.price || 0)),
        0
      )
    };

    // Buscar productos relacionados con la pregunta

    const palabras = preguntaLower
      .split(" ")
      .filter(p => p.length > 2);

    const productosRelacionados = productos
      .filter(producto => {

        const nombre =
          (producto.name || "").toLowerCase();

        const descripcion =
          (producto.description || "").toLowerCase();

        return palabras.some(palabra =>
          nombre.includes(palabra) ||
          descripcion.includes(palabra)
        );

      })
      .slice(0, 20)
      .map(producto => ({
        nombre: producto.name,
        descripcion: producto.description,
        precio: producto.price,
        stock: producto.stock,
        stock_bodega: producto.stock_bodega,
        stock_tienda: producto.stock_tienda
      }));

    const contexto = `
Eres WISSI AI.

Datos generales del negocio:

${JSON.stringify(resumen, null, 2)}

Productos relacionados con la consulta:

${JSON.stringify(productosRelacionados, null, 2)}

Pregunta del usuario:

${pregunta}

Instrucciones:

- Responde en español.
- Usa los productos relacionados si existen.
- Usa nombre y descripción para encontrar coincidencias.
- Si no hay coincidencias, responde con la información general del inventario.
`;

    const result =
      await model.generateContent(contexto);

    return result.response.text();

  } catch (error) {

    console.error("Error Gemini:", error);

    return "Error al consultar Gemini.";
  }
}

