#include <string.h> // Include the String library

bool command_recived = false;
String path = "root/";
uint32_t device_id = 0;

void setup() {
  // put your setup code here, to run once:
  Serial.begin(9600);
  pinMode(13, OUTPUT);
  digitalWrite(13, LOW);
}

void loop() {
  String command = get_serial_input();
  run_command(command);
  //delay(500);
  //Serial.println("responce from arduino...");
  delay(1000);
  digitalWrite(13, LOW);
}

String get_serial_input(){
  while(!Serial.available());
  if (Serial.available()) {
    String input_command = Serial.readStringUntil('\n'); // Read the input from Serial and store it in a String object
    return input_command;
  }
  return "Error";
}

void run_command(String command){
  if(command == "pwd"){
    digitalWrite(13, HIGH);
    Serial.println(path);
  }else if(command == "id"){
    path = "root/id/";
    Serial.println("ok");
  }else if(command == "get_id"){
    if(device_id == 0){
      Serial.println("null");
    }else{
      Serial.println(device_id);
    }
  }else if(command == "set_id"){
    Serial.println("ok");
    String id = get_serial_input();
    device_id = id.toInt();
    Serial.println("ok");
  }else if(command == "test"){
    Serial.print("ok-");
    Serial.println(10);
  }

}
