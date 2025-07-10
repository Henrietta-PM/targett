Here's the fixed version with all missing closing brackets and proper formatting:

```jsx
                                <div className="mt-3 p-3 rounded-lg bg-white border border-purple-200">
                                  <div className={`flex items-center gap-2 ${
                                    savingsPlan.willMeetTarget ? 'text-green-600' : 'text-red-600'
                                  }`}>
                                    {savingsPlan.willMeetTarget ? (
                                      <>✅ You'll reach your goal in time!</>
                                    ) : (
                                      <>⚠️ You might not reach your goal in time</>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Target Amount *
                            </label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                                {getCurrencySymbol(currency)}
                              </span>
                              <input
                                type="number"
                                value={targetAmount}
                                onChange={(e) => setTargetAmount(e.target.value)}
                                className={`w-full pl-8 pr-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 ${
                                  errors.targetAmount ? 'border-red-500' : 'border-gray-300'
                                }`}
                                placeholder="0.00"
                                min="0"
                              />
                            </div>
                            {errors.targetAmount && (
                              <p className="text-red-500 text-xs mt-1">{errors.targetAmount}</p>
                            )}
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Auto-save Amount
                            </label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                                {getCurrencySymbol(currency)}
                              </span>
                              <input
                                type="number"
                                value={autoSaveAmount}
                                onChange={(e) => setAutoSaveAmount(e.target.value)}
                                className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                                placeholder="0.00"
                                min="0"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Auto-save Frequency
                            </label>
                            <select
                              value={autoSaveFrequency}
                              onChange={(e) => setAutoSaveFrequency(e.target.value as 'daily' | 'weekly' | 'monthly')}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                            >
                              <option value="daily">Daily</option>
                              <option value="weekly">Weekly</option>
                              <option value="monthly">Monthly</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>
                )}

                {step === 4 && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold mb-4">Review & Confirm</h3>
                      <div className="space-y-4">
                        <div className="bg-purple-50 p-4 rounded-lg">
                          <h4 className="font-medium text-purple-900">Trip Summary</h4>
                          <div className="mt-2 space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-gray-600">Trip Type:</span>
                              <span className="font-medium">{tripType.charAt(0).toUpperCase() + tripType.slice(1)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Destination:</span>
                              <span className="font-medium">{destination}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Travel Date:</span>
                              <span className="font-medium">{new Date(targetDate).toLocaleDateString()}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Duration:</span>
                              <span className="font-medium">{duration} days</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">Target Amount:</span>
                              <span className="font-medium">{formatAmount(parseFloat(targetAmount))}</span>
                            </div>
                            {autoSaveAmount && (
                              <div className="flex justify-between">
                                <span className="text-gray-600">Auto-save Plan:</span>
                                <span className="font-medium">
                                  {formatAmount(parseFloat(autoSaveAmount))} {autoSaveFrequency}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex justify-between mt-6 sm:mt-8">
                  <Button
                    variant="outline"
                    onClick={step === 1 ? onClose : () => setStep(step - 1)}
                    className="text-xs sm:text-sm px-3 py-2 sm:px-4"
                  >
                    {step === 1 ? 'Cancel' : 'Back'}
                  </Button>

                  <Button
                    onClick={step === 4 ? handleSubmit : () => {
                      if (validateStep(step)) {
                        setStep(step + 1)
                      }
                    }}
                    isLoading={loading}
                    className="text-xs sm:text-sm px-3 py-2 sm:px-4"
                  >
                    {step === 4 ? 'Create Trip Plan' : 'Continue'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
```