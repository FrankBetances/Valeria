fun main(args: Array<String>) {
    when (args.getOrNull(0)) {
        "logica" -> logica()
        "punta" -> punta(java.io.File(args[1]))
        "hoja" -> hoja(java.io.File(args[1]), java.io.File(args[2]))
        else -> println("logica | punta CARPETA | hoja stickers.json CARPETA")
    }
}
