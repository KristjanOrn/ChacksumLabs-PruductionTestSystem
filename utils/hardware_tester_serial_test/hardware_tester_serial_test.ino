#include "test_interface.h"

enum command_list{
  read_adc_ch_1,
  read_adc_ch_2
};

/* struct pms_command commands[] = {
  {
    .command_string = "read-adc-1",
    .command_id = read_adc_ch_1
  },
  {
    .command_string = "read-adc-2",
    .command_id = read_adc_ch_2
  }
}; */

void serial_send(char* msg){
  Serial.println(msg);
}

void command_handler(int command_id){
  switch(command_id){
    case 1:
      // Test executon implimented by user
      break;
    case 2:
      // Test executon implimented by user
      break;
    default:
      pms_default_command_handler(command_id);
  }
}

void setup() {
  
  struct pms_settings configs = {
    buffer_size = 30,
    time_out = 5000
  };

  Serial.begin(9600);
  pms_register_sender(&serial_send);
  pms_register_command_handler(&command_handler);
  pms_load_setings(configs);
}

void loop() {
  pms_main_loop_iteration();
}