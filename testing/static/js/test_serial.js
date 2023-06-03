class Serial {
  constructor() {
    this.port = null;
    this.reader = null;
    this.writer = null;
    this.status = false;
  }

  async connect() {
    try {
      this.port = await navigator.serial.requestPort();
      await this.port.open({ baudRate: 9600 });

      this.reader = this.port.readable.getReader();
      this.writer = this.port.writable.getWriter();
      
      this.status = true;
      console.log("Connected to serial port");
      return true;
    } catch (error) {
      console.error("Failed to connect:", error);
      return false;
    }
  }

  async disconnect() {
    try {
      if (this.reader) {
        await this.reader.cancel();
        this.reader.releaseLock();
        this.reader = null;
      }

      if (this.writer) {
        await this.writer.close();
        this.writer.releaseLock();
        this.writer = null;
      }

      if (this.port) {
        await this.port.close();
        this.port = null;
      }

      this.status = false;
      console.log("Disconnected from serial port");
      return true;
    } catch (error) {
      console.error("Failed to disconnect:", error);
      return false;
    }
  }

  async read(timeout) {
    try {
      let receivedText = "";
      while (true) {
        const { value, done } = await Promise.race([
          this.reader.read(),
          this.timeoutPromise(timeout).then(()=> {throw new Error('Timeout')}),
        ]);
        if (done) {
          break;
        }
        const chunk = new TextDecoder().decode(value);
        receivedText += chunk;
        if (receivedText.includes("\n")) {
          break;
        }
      }
      return {error: null, data: receivedText.trim()}


    } catch (e) {
      return {error: e, data: null}
    }
  }

  async write(data) {
    try {
      const dataToSend = new TextEncoder().encode(data);
      await this.writer.write(dataToSend);
      await this.writer.ready;
      console.log("Data written:", data);
      return true;
    } catch (error) {
      console.error("Error while writing:", error);
      return false;
    }
  }

  timeoutPromise(timeout) {
    return new Promise((resolve) => setTimeout(resolve, timeout));
  }

  async get_status(){
    return this.status;
  }
}

export default Serial;