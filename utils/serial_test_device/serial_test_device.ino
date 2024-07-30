#include <string.h>  // Include the String library

bool command_recived = false;
String path = "root/";
uint32_t device_id = 0;

void setup() {
  // put your setup code here, to run once:
  Serial.begin(115200);
  pinMode(13, OUTPUT);
  digitalWrite(13, LOW);
}

void loop() {
  String command = "";
  String arg = "";
  get_serial_input(command, arg);
  run_command(command, arg);
  //delay(500);
  //Serial.println("responce from arduino...");
  digitalWrite(13, LOW);
}

void get_serial_input(String &input_command, String &arg) {
  while (!Serial.available());
  if (Serial.available()) {
    input_command = Serial.readStringUntil('\n');  // Read the input from Serial and store it in a String object
    input_command.trim();
    int var_index = input_command.indexOf("|");
    if (var_index > 0) {
      arg = input_command.substring(var_index + 1, input_command.length());
      input_command = input_command.substring(0, var_index);
    }
  }
}

void run_command(String command, String arg) {
  if (command == "pwd") {
    digitalWrite(13, HIGH);
    Serial.println(path);
  } else if (command == "id") {
    path = "root/id/";
    Serial.println("ok");
  } else if (command == "get_id") {
    if (device_id == 0) {
      Serial.println("ok|null");
    } else {
      Serial.print("ok|");
      Serial.println(device_id);
    }
  } else if (command == "set_id") {
    device_id = arg.toInt();
    Serial.println("ok");
  } else if (command == "test") {
    Serial.print("ok|");
    Serial.println(10);
  } else if (command == "{\"command\":\"get_id\"}") {
    if (device_id == 0) {
      Serial.println("{\"status\":\"ok\",\"ack\":\"get_id\",\"result\":\"null\"}");
    } else {
      Serial.print("{\"status\":\"ok\",\"ack\":\"get_id\",\"result\":\"");
      Serial.print(device_id);
      Serial.println("\"}");
    }
  } else if (command == "{\"command\":\"test\"}") {
    Serial.print("{\"status\":\"ok\",\"ack\":\"test\",\"result\":\"");
    Serial.print(100);
    Serial.println("\"}");
  } else if (command == "{\"command\":\"set_id\",\"id\":1235}") {
    Serial.print("{\"status\":\"ok\",\"ack\":\"set_id\",\"result\":\"");
    Serial.print(100);
    Serial.println("\"}");
  } else if (command == "{\"command\":\"rip_power\",\"abdomen_enable\":true,\"thorax_enable\":false}") {
    Serial.print("{\"status\":\"ok\",\"ack\":\"rip_power\"}");
  } else if (command == "{\"command\":\"get_device_type\"}") {
    Serial.println("{\"status\":\"ok\",\"ack\":\"get_device_type\",\"result\":\"test_controller\"}");
  }else{
    Serial.println("No command found");
  }
}
