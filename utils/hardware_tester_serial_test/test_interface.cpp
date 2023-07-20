#include "test_interface.h"

static func_ptr_sender send_msg = ((void*)0);
static func_ptr_reader read_msg = ((void*)0);
static func_ptr_command_handler command_handler = ((void*)0);

static struct pms_settings settings; 
static struct pms_command* commands;

void pms_main_loop_iteration() {
    if (send_msg != ((void*)0)) {
        send_msg("test");
    }

    /* Check if there is msg was reviced and read the msg*/
    /* Update statemashine */
    /* Handles command management, findes command in registered commands */
    /* Calls registered command handler */
    /* Command queuing if enabled */
    /* Check if command is done and handles */
    /* 
      The test execution should not be blocking to allow the backend to run queuing and track what tests have been closed
    */
}

void pms_register_sender(func_ptr_sender sender) {
    send_msg = sender;
}

void pms_register_reader(func_ptr_reader reader){
  read_msg = reader;
}

void pms_register_command_handler(func_ptr_command_handler handler){
  command_handler = handler;
}

void pms_load_settings(struct pms_settings new_settings){
  settings = new_settings;
  commands = struct pms_commands buf[settings.max_number_of_commands];
}