#ifndef TEST_INTERFACE_H
#define TEST_INTERFACE_H


typedef void (*func_ptr_sender)(char*);
typedef void (*func_ptr_reader)(char*);
typedef void (*func_ptr_command_handler)(char*);

enum msg_formats{
  json,
  string,
  yml
};

struct pms_settings {
  int max_command_length;
  int timeout_ms;
  int max_number_of_commands;
};

struct pms_command{
  char* command_string;
  int command_id;
};

/*
 * Handles communication and message state mashine
*/
void pms_main_loop_iteration();

void pms_register_command_handler(func_ptr_command_handler handler);
//void pms_register_commands();


/*
 * Registered function should take a pointer as argument pointing the the reciving buffer.
 * The function should return a 0 indicating that if the data available to read and 1 if no data is available to read
*/
void pms_register_recivever(func_ptr_reader reader);

/*
 * Registered function should have a single char pointer input vareable and return nothing
*/
void pms_register_sender(func_ptr_sender sender);

void pms_default_command_handler(int command_id);


/* Not sure if needed moght remove later on */
void pms_load_setings(struct pms_settings);

#endif 