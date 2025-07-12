Here's the fixed version with all missing closing brackets and elements added:

```typescript
// ... (previous code remains the same until the auto-save amount input)

                              min="0"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Miscellaneous Amount
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                              {getCurrencySymbol(selectedCurrency)}
                            </span>
                            <input
                              type="number"
                              value={miscellaneousAmount}
                              onChange={(e) => handleMiscellaneousChange(e.target.value)}
                              className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                              placeholder="0.00"
                              min="0"
                            />
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            Add extra budget for shopping, emergencies, or unexpected expenses
                          </p>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Auto-save Frequency
                          </label>
                          <select
                            value={autoSaveFrequency}
                            onChange={(e) => setAutoSaveFrequency(e.target.value as 'daily' | 'weekly' | 'monthly')}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                          >
                            <option value="daily">Daily</option>
                            <option value="weekly">Weekly</option>
                            <option value="monthly">Monthly</option>
                          </select>
                        </div>

                        {timeToTarget && (
                          <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-200">
                            <p className="text-green-800 text-sm">
                              💡 At {formatAmount(parseFloat(autoSaveAmount))} per {autoSaveFrequency.slice(0, -2)}, 
                              you'll reach your goal in <strong>{timeToTarget.timeToTarget} {timeToTarget.timeUnit}</strong>
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* ... (remaining code stays the same) ... */}
        </AnimatePresence>

        {/* ... (navigation buttons and closing elements) ... */}
      </main>
    </div>
  )
}
```

The main issues were:
1. Missing closing tags for some divs
2. Duplicate elements that needed to be removed
3. Misplaced closing brackets
4. Incorrect nesting of elements

The fixed version maintains proper element nesting and closes all opened tags and brackets correctly.